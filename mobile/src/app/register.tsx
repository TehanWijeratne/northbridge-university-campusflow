import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { FACULTIES } from '@/api/types';
import { AuthShell } from '@/components/AuthShell';
import { AuthHero, AuthSwitch } from '@/components/AuthParts';
import { SelectField, TextField } from '@/components/ui/forms';
import { Banner, Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';
import { colors, fonts, spacing } from '@/theme';

const EMPTY = { name: '', email: '', studentId: '', faculty: '', phone: '', password: '', confirm: '' };
type Values = typeof EMPTY;

/** 0-4 score: length, letters+numbers, mixed case, symbol. */
function strength(pw: string) {
  if (!pw) return 0;
  let s = pw.length >= 8 ? 1 : 0;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/[^a-z0-9]/i.test(pw)) s++;
  return s;
}
const STRENGTH = [
  { label: 'Too short', color: colors.danger },
  { label: 'Weak', color: colors.danger },
  { label: 'Fair', color: colors.warning },
  { label: 'Good', color: colors.primary },
  { label: 'Strong', color: colors.success },
];

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { toast } = useFeedback();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const score = strength(values.password);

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
    <AuthShell>
      <AuthHero title="Create Account" subtitle="Sign up with your Northbridge student details" />

      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}

      <View style={styles.form}>
        <TextField label="Full name" required placeholder="e.g. Peter Jackson" value={values.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>
            <TextField label="Student ID" required placeholder="NBU240123" value={values.studentId} onChangeText={set('studentId')} error={errors.studentId} autoCapitalize="characters" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Phone" placeholder="+1 555 010 0000" value={values.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" />
          </View>
        </View>
        <SelectField label="Faculty" value={values.faculty} onChange={set('faculty')} options={FACULTIES} icon="school-outline" placeholder="Select your faculty" />
        <TextField label="University email" required placeholder="name@student.northbridge.edu" value={values.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <View>
          <TextField label="Password" required placeholder="At least 8 characters" value={values.password} onChangeText={set('password')} error={errors.password} secure autoComplete="new-password" />
          {!!values.password && !errors.password && (
            <View style={styles.meterRow} accessibilityLabel={`Password strength: ${STRENGTH[score].label}`}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.meterBar, { backgroundColor: i <= score ? STRENGTH[score].color : colors.divider }]} />
              ))}
              <Text style={[styles.meterText, { color: STRENGTH[score].color }]}>{STRENGTH[score].label}</Text>
            </View>
          )}
        </View>
        <TextField label="Confirm password" required placeholder="Re-enter password" value={values.confirm} onChangeText={set('confirm')} error={errors.confirm} secure autoComplete="new-password" onSubmitEditing={submit} />
      </View>

      <Button title="Create Account" onPress={submit} loading={loading} />
      <View style={{ paddingBottom: spacing.lg }}>
        <AuthSwitch text="Already have an account?" action="Log In" onPress={() => router.replace('/login')} />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  pair: { flexDirection: 'row', gap: spacing.md },
  meterRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  meterBar: { flex: 1, height: 4, borderRadius: 2 },
  meterText: { fontFamily: fonts.medium, fontSize: 11, minWidth: 56, textAlign: 'right' },
});
