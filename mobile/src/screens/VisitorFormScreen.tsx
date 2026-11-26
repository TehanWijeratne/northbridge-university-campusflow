import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError } from '@/api/client';
import { staffApi, visitorApi, type VisitorInput } from '@/api/services';
import { DEPARTMENTS, type Visitor } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { DateField, FormSection, SelectField, TextField, TimeField } from '@/components/ui/forms';
import { Banner, Button, LoadingState, Segmented } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { todayISO } from '@/lib/format';
import { hasErrors, rules, validate } from '@/lib/validation';

type HostType = VisitorInput['hostType'];
const EMPTY = { visitorName: '', phone: '', email: '', idNumber: '', purpose: '', hostStaff: '', hostDepartment: '', visitDate: todayISO(), expectedArrival: '', vehicleNumber: '' };

/** Module 6 - register (or edit) a visitor. Shared by students and administrators. */
export default function VisitorFormScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const existing = useApi(() => (edit ? visitorApi.get(edit) : Promise.resolve(null)), [edit]);
  if (existing.loading) return <Screen header={<Header title="Edit visitor" />}><LoadingState /></Screen>;
  return <VisitorForm key={existing.data?._id ?? 'new'} edit={edit} initial={existing.data} />;
}

function VisitorForm({ edit, initial: v }: { edit?: string; initial: Visitor | null }) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const staff = useApi(() => staffApi.list({ active: true }), []);

  const [hostType, setHostType] = useState<HostType>(v?.hostType ?? (isAdmin ? 'Department' : 'Self'));
  const [values, setValues] = useState(
    v
      ? {
          visitorName: v.visitorName, phone: v.phone, email: v.email, idNumber: v.idNumber, purpose: v.purpose,
          hostStaff: v.hostStaff?._id ?? '', hostDepartment: v.hostDepartment, visitDate: v.visitDate,
          expectedArrival: v.expectedArrival, vehicleNumber: v.vehicleNumber,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      visitorName: [rules.required("Visitor's name"), rules.minLength(2, 'Name')],
      phone: [rules.required('Phone'), rules.phone()],
      email: [(v) => (v.trim() ? rules.email()(v) : null)],
      purpose: [rules.required('Purpose'), rules.minLength(3, 'Purpose')],
      visitDate: [rules.required('Visit date')],
      expectedArrival: [rules.required('Arrival time')],
      hostStaff: [(v) => (hostType === 'Staff' && !v ? 'Choose the staff member being visited' : null)],
      hostDepartment: [(v) => (hostType === 'Department' && !v ? 'Choose the department being visited' : null)],
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;

    const body: VisitorInput = {
      visitorName: values.visitorName.trim(), phone: values.phone.trim(), email: values.email.trim() || undefined,
      idNumber: values.idNumber.trim() || undefined, purpose: values.purpose.trim(), hostType,
      hostStaff: hostType === 'Staff' ? values.hostStaff : undefined,
      hostDepartment: hostType === 'Department' ? values.hostDepartment : undefined,
      visitDate: values.visitDate, expectedArrival: values.expectedArrival, vehicleNumber: values.vehicleNumber.trim() || undefined,
    };
    setSaving(true);
    try {
      const saved = edit ? await visitorApi.update(edit, body) : await visitorApi.create(body);
      toast(edit ? 'Visitor updated' : isAdmin ? 'Visitor registered & approved' : 'Visitor request sent to Campus Security');
      router.replace(`/visitor/${saved._id}`);
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      setErrors(err.fields);
    } finally {
      setSaving(false);
    }
  };

  const hostOptions: { value: HostType; label: string }[] = isAdmin
    ? [{ value: 'Department', label: 'Department' }, { value: 'Staff', label: 'Staff member' }]
    : [{ value: 'Self', label: 'Me' }, { value: 'Staff', label: 'Staff' }, { value: 'Department', label: 'Department' }];

  return (
    <Screen
      header={<Header title={edit ? 'Edit visitor' : 'Register a visitor'} />}
      footer={<Footer><Button title={edit ? 'Save changes' : isAdmin ? 'Register visitor' : 'Submit for approval'} icon="paper-plane-outline" onPress={submit} loading={saving} /></Footer>}
    >
      {!isAdmin && !edit && <Banner icon="shield-checkmark-outline" text="Campus Security reviews each request. Once approved, your visitor gets a pass code to show at the Main Gate." />}
      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}

      <FormSection title="Visitor">
        <TextField label="Full name" required icon="person-outline" value={values.visitorName} onChangeText={set('visitorName')} error={errors.visitorName} placeholder="As shown on their ID" />
        <TextField label="Phone" required icon="call-outline" keyboardType="phone-pad" value={values.phone} onChangeText={set('phone')} error={errors.phone} placeholder="+1 555 300 0000" />
        <TextField label="Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={values.email} onChangeText={set('email')} error={errors.email} />
        <TextField label="ID / passport number" icon="card-outline" value={values.idNumber} onChangeText={set('idNumber')} />
      </FormSection>

      <FormSection title="Visit">
        <TextField label="Purpose of visit" required icon="chatbox-outline" value={values.purpose} onChangeText={set('purpose')} error={errors.purpose} placeholder="e.g. Family visit, project meeting" />
        <Segmented value={hostType} onChange={(h) => { setHostType(h); setErrors({}); }} options={hostOptions} />
        {hostType === 'Staff' && (
          <SelectField
            label="Staff member"
            required
            searchable
            icon="person-outline"
            value={values.hostStaff}
            onChange={set('hostStaff')}
            error={errors.hostStaff}
            placeholder={staff.loading ? 'Loading staff…' : 'Who are they visiting?'}
            options={(staff.data ?? []).map((s) => ({ value: s._id, label: s.fullName, subtitle: `${s.jobTitle} · ${s.department}` }))}
          />
        )}
        {hostType === 'Department' && (
          <SelectField label="Department" required icon="business-outline" value={values.hostDepartment} onChange={set('hostDepartment')} options={DEPARTMENTS} error={errors.hostDepartment} />
        )}
        <DateField label="Visit date" required value={values.visitDate} onChange={set('visitDate')} minDate={todayISO()} error={errors.visitDate} />
        <TimeField label="Expected arrival" required value={values.expectedArrival} onChange={set('expectedArrival')} from="06:00" to="22:00" error={errors.expectedArrival} />
        <TextField label="Vehicle registration" icon="car-outline" autoCapitalize="characters" value={values.vehicleNumber} onChangeText={set('vehicleNumber')} hint="Only if they need to park on campus" />
      </FormSection>
    </Screen>
  );
}
