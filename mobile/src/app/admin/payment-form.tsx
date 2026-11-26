import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError } from '@/api/client';
import { paymentApi, userApi } from '@/api/services';
import { PAYMENT_METHODS, PAYMENT_STATUSES, PAYMENT_TYPES, type Payment } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { ChoiceField, DateField, FormSection, SelectField, TextField } from '@/components/ui/forms';
import { Banner, Button, LoadingState } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { addDays, toISODate } from '@/lib/format';
import { hasErrors, rules, validate } from '@/lib/validation';

/** Module 4 - create / edit a (simulated) payment record for a student. */
export default function PaymentForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useApi(() => (id ? paymentApi.get(id) : Promise.resolve(null)), [id]);
  if (existing.loading) return <Screen header={<Header title="Edit payment" />}><LoadingState /></Screen>;
  return <PaymentFormBody key={existing.data?._id ?? 'new'} id={id} initial={existing.data} />;
}

function PaymentFormBody({ id, initial: p }: { id?: string; initial: Payment | null }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const students = useApi(() => userApi.list({ role: 'student' }), []);
  const [values, setValues] = useState(
    p
      ? {
          student: p.student._id, type: p.type, description: p.description, amount: String(p.amount),
          dueDate: toISODate(new Date(p.dueDate)), status: p.status as string, method: p.method ?? '', notes: p.notes,
        }
      : { student: '', type: 'Tuition', description: '', amount: '', dueDate: toISODate(addDays(new Date(), 14)), status: 'Pending', method: '', notes: '' },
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
      student: [rules.required('Student')],
      description: [rules.required('Description'), rules.minLength(3, 'Description')],
      amount: [rules.number(0, 1_000_000, 'Amount')],
      dueDate: [rules.required('Due date')],
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;
    const body = {
      student: values.student, type: values.type, description: values.description.trim(), amount: Number(values.amount),
      dueDate: values.dueDate, status: values.status, method: values.method || undefined, notes: values.notes.trim(),
    };
    setSaving(true);
    try {
      const saved = id ? await paymentApi.update(id, body) : await paymentApi.create(body);
      toast(id ? 'Payment updated' : 'Payment record created');
      if (id) router.back();
      else router.replace(`/payment/${saved._id}`);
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
      header={<Header title={id ? 'Edit payment' : 'New payment record'} subtitle="Simulated – no real transaction" />}
      footer={<Footer><Button title={id ? 'Save changes' : 'Create record'} icon="checkmark" onPress={submit} loading={saving} /></Footer>}
    >
      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
      <FormSection title="Bill to">
        <SelectField
          label="Student"
          required
          searchable
          icon="person-outline"
          value={values.student}
          onChange={set('student')}
          error={errors.student}
          placeholder={students.loading ? 'Loading students…' : 'Choose a student'}
          options={(students.data ?? []).map((s) => ({ value: s._id, label: s.name, subtitle: `${s.studentId ?? ''} · ${s.email}` }))}
        />
      </FormSection>
      <FormSection title="Charge">
        <SelectField label="Type" required icon="pricetag-outline" value={values.type} onChange={set('type')} options={PAYMENT_TYPES} />
        <TextField label="Description" required icon="document-text-outline" placeholder="e.g. Tuition fee – Semester 1, 2027" value={values.description} onChangeText={set('description')} error={errors.description} />
        <TextField label="Amount (USD)" required icon="cash-outline" keyboardType="decimal-pad" value={values.amount} onChangeText={set('amount')} error={errors.amount} />
        <DateField label="Due date" required value={values.dueDate} onChange={set('dueDate')} error={errors.dueDate} />
      </FormSection>
      <FormSection title="Status">
        <ChoiceField options={PAYMENT_STATUSES} value={values.status} onChange={set('status')} />
        {values.status === 'Paid' && <SelectField label="Payment method" icon="card-outline" value={values.method} onChange={set('method')} options={PAYMENT_METHODS} placeholder="Cash (default)" />}
        <TextField label="Internal notes" multiline value={values.notes} onChangeText={set('notes')} maxLength={300} />
      </FormSection>
    </Screen>
  );
}
