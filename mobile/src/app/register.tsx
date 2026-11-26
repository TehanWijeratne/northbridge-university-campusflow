import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { FACULTIES } from '@/api/types';
import { Header, Screen } from '@/components/ui/Screen';
import { FormSection, SelectField, TextField } from '@/components/ui/forms';
import { Banner, Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';
import { colors, spacing, type } from '@/theme';

const EMPTY = { name: '', email: '', studentId: '', faculty: '', phone: '', password: '', confirm: '' };
type Values = typeof EMPTY;

export default function Register() {
  const { signUp } = useAuth();
  const { toast } = useFeedback();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof Values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      name: [rules.required('Full name'), rules.minLength(2, 'Full name')],
      email: [rules.required('Email'), rules.email()],
      studentId: [rules.required('Student ID'), rules.studentId()],
      phone: [rules.phone(true)],
      password: [rules.password()],
      confirm: [(v) => (v === values.password ? null : 'Passwords do not match')],
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;
    setLoading(true);
    try {
      const { confirm: _c, ...body } = values;
      await signUp({ ...body, studentId: body.studentId.toUpperCase().trim(), email: body.email.trim() });
      toast('Account created — welcome to CampusFlow!');
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      setErrors(err.fields as typeof errors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen header={<Header title="Create account" />}>
      <View style={{ gap: 4 }}>
        <Text style={type.h1}>Join CampusFlow</Text>
        <Text style={type.small}>Register with your Northbridge student details to book facilities and access campus services.</Text>
      </View>

      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}

      <FormSection title="About you">
        <TextField label="Full name" required icon="person-outline" placeholder="e.g. Peter Jackson" value={values.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
        <TextField label="Student ID" required icon="id-card-outline" placeholder="NBU240123" value={values.studentId} onChangeText={set('studentId')} error={errors.studentId} autoCapitalize="characters" hint="Printed on your Northbridge ID card" />
        <SelectField label="Faculty" value={values.faculty} onChange={set('faculty')} options={FACULTIES} icon="school-outline" placeholder="Select your faculty" />
        <TextField label="Phone" icon="call-outline" placeholder="+1 555 010 0000" value={values.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" />
      </FormSection>

      <FormSection title="Sign-in details">
        <TextField label="University email" required icon="mail-outline" placeholder="name@student.northbridge.edu" value={values.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <TextField label="Password" required icon="lock-closed-outline" placeholder="At least 8 characters" value={values.password} onChangeText={set('password')} error={errors.password} secure hint="Use 8+ characters with a letter and a number" autoComplete="new-password" />
        <TextField label="Confirm password" required icon="lock-closed-outline" placeholder="Re-enter password" value={values.confirm} onChangeText={set('confirm')} error={errors.confirm} secure autoComplete="new-password" />
      </FormSection>

      <Button title="Create account" onPress={submit} loading={loading} />
      <Text style={[type.small, { textAlign: 'center', marginBottom: spacing.lg }]}>
        Already registered?{' '}
        <Link href="/login" replace style={{ color: colors.primary, fontFamily: 'Poppins_600SemiBold' }}>Sign in</Link>
      </Text>
    </Screen>
  );
}
