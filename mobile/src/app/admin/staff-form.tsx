import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError, type LocalImage } from '@/api/client';
import { staffApi } from '@/api/services';
import { DEPARTMENTS, type Staff } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { ChoiceField, FormSection, ImageField, SelectField, SwitchRow, TextField } from '@/components/ui/forms';
import { Banner, Button, LoadingState } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { hasErrors, rules, validate } from '@/lib/validation';

const EMPTY = { staffId: '', title: '', firstName: '', lastName: '', jobTitle: '', department: '', email: '', phone: '', office: '', bio: '' };

/** Module 3 - add / edit a staff member (admin), including profile photo upload. */
export default function StaffForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useApi(() => (id ? staffApi.get(id) : Promise.resolve(null)), [id]);
  if (existing.loading) return <Screen header={<Header title="Edit staff" />}><LoadingState /></Screen>;
  return <StaffFormBody key={existing.data?._id ?? 'new'} id={id} initial={existing.data} />;
}

function StaffFormBody({ id, initial: s }: { id?: string; initial: Staff | null }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [values, setValues] = useState(
    s
      ? { staffId: s.staffId, title: s.title, firstName: s.firstName, lastName: s.lastName, jobTitle: s.jobTitle, department: s.department, email: s.email, phone: s.phone, office: s.office, bio: s.bio }
      : EMPTY,
  );
  const [active, setActive] = useState(s?.isActive ?? true);
  const [photo, setPhoto] = useState<LocalImage | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      staffId: [rules.required('Staff ID'), rules.staffId()],
      firstName: [rules.required('First name')],
      lastName: [rules.required('Last name')],
      jobTitle: [rules.required('Job title'), rules.minLength(2, 'Job title')],
      department: [rules.required('Department')],
      email: [rules.required('Email'), rules.email()],
      phone: [rules.phone(true)],
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;
    const data = {
      ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])),
      staffId: values.staffId.trim().toUpperCase(),
      phone: values.phone.trim() || undefined,
      isActive: active,
    };
    setSaving(true);
    try {
      const saved = id ? await staffApi.update(id, data, photo) : await staffApi.create(data, photo);
      toast(id ? 'Staff profile updated' : 'Staff member added');
      if (id) router.back();
      else router.replace(`/staff/${saved._id}`);
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      setErrors(err.fields);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<Header title={id ? 'Edit staff member' : 'New staff member'} />}
      footer={<Footer><Button title={id ? 'Save changes' : 'Add staff member'} icon="checkmark" onPress={submit} loading={saving} /></Footer>}
    >
      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
      <ImageField shape="round" label={photo || s?.photo ? 'Change photo' : 'Add photo'} imageUri={photo?.uri ?? s?.photo?.url} onPick={setPhoto} onError={(m) => toast(m, 'error')} />

      <FormSection title="Identity">
        <TextField label="Staff ID" required icon="id-card-outline" placeholder="STF0123" autoCapitalize="characters" value={values.staffId} onChangeText={set('staffId')} error={errors.staffId} />
        <ChoiceField label="Title" options={['Prof.', 'Dr.', 'Mr.', 'Ms.', 'Mx.']} value={values.title} onChange={set('title')} />
        <TextField label="First name" required value={values.firstName} onChangeText={set('firstName')} error={errors.firstName} />
        <TextField label="Last name" required value={values.lastName} onChangeText={set('lastName')} error={errors.lastName} />
      </FormSection>

      <FormSection title="Role">
        <TextField label="Job title" required icon="briefcase-outline" placeholder="e.g. Senior Lecturer" value={values.jobTitle} onChangeText={set('jobTitle')} error={errors.jobTitle} />
        <SelectField label="Department" required icon="business-outline" value={values.department} onChange={set('department')} options={DEPARTMENTS} error={errors.department} />
        <TextField label="Short bio" multiline value={values.bio} onChangeText={set('bio')} maxLength={1000} />
        <SwitchRow label="Active" description="Inactive staff are hidden from the student directory" value={active} onChange={setActive} />
      </FormSection>

      <FormSection title="Contact">
        <TextField label="Email" required icon="mail-outline" keyboardType="email-address" autoCapitalize="none" placeholder="name@northbridge.edu" value={values.email} onChangeText={set('email')} error={errors.email} />
        <TextField label="Phone" icon="call-outline" keyboardType="phone-pad" value={values.phone} onChangeText={set('phone')} error={errors.phone} />
        <TextField label="Office" icon="location-outline" placeholder="Kepler 2.18" value={values.office} onChangeText={set('office')} />
      </FormSection>
    </Screen>
  );
}
