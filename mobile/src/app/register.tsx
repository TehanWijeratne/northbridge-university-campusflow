import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { FACULTIES } from '@/api/types';
import { AuthShell } from '@/components/AuthShell';
import { AuthHero, AuthSwitch, authButtonStyle } from '@/components/AuthParts';
import { SelectField, TextField } from '@/components/ui/forms';
import { Banner, Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';
import { colors, fonts, spacing, university } from '@/theme';

const U = 'university' as const;

const EMPTY = { firstName: '', lastName: '', email: '', studentId: '', faculty: '', phone: '', password: '', confirm: '' };
type Values = typeof EMPTY;
type Errors = Partial<Record<keyof Values | 'name', string>>;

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
  { label: 'Good', color: university.navy },
  { label: 'Strong', color: colors.success },
];

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { toast } = useFeedback();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const score = strength(values.password);

  const set = (k: keyof Values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      firstName: [rules.required('First name')],
      lastName: [rules.required('Last name')],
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
      const { confirm: _c, firstName, lastName, ...body } = values;
      const name = `${firstName.trim()} ${lastName.trim()}`;
      await signUp({ ...body, name, studentId: body.studentId.toUpperCase().trim(), email: body.email.trim() });
      toast('Account created — welcome to CampusFlow!');
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      // The API reports a problem with the combined name as "name"; show it under the first name.
      const fields = err.fields as Errors;
      setErrors(fields.name ? { ...fields, firstName: fields.name } : fields);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <AuthHero title="Sign up" subtitle="Create your CampusFlow student account" />

      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}

      <View style={styles.form}>
        <View style={styles.pair}>
          <View style={styles.half}>
            <TextField variant={U} label="First name" required placeholder="First name" value={values.firstName} onChangeText={set('firstName')} error={errors.firstName} autoComplete="given-name" textContentType="givenName" />
          </View>
          <View style={styles.half}>
            <TextField variant={U} label="Last name" required placeholder="Last name" value={values.lastName} onChangeText={set('lastName')} error={errors.lastName} autoComplete="family-name" textContentType="familyName" />
          </View>
        </View>
        <TextField variant={U} label="University email" required placeholder="name@student.northbridge.edu" value={values.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <View style={styles.pair}>
          <View style={styles.half}>
            <TextField variant={U} label="Student ID" required placeholder="NBU240123" value={values.studentId} onChangeText={set('studentId')} error={errors.studentId} autoCapitalize="characters" />
          </View>
          <View style={styles.half}>
            <TextField variant={U} label="Phone number" placeholder="+1" value={values.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" autoComplete="tel" />
          </View>
        </View>
        <SelectField variant={U} label="Faculty" value={values.faculty} onChange={set('faculty')} options={FACULTIES} icon="school-outline" placeholder="Select your faculty" />
        <View>
          <View style={styles.pair}>
            <View style={styles.half}>
              <TextField variant={U} label="Password" required placeholder="8+ characters" value={values.password} onChangeText={set('password')} error={errors.password} secure autoComplete="new-password" />
            </View>
            <View style={styles.half}>
              <TextField variant={U} label="Confirm password" required placeholder="Re-enter" value={values.confirm} onChangeText={set('confirm')} error={errors.confirm} secure autoComplete="new-password" onSubmitEditing={submit} />
            </View>
          </View>
          {!!values.password && !errors.password && (
            <View style={styles.meterRow} accessibilityLabel={`Password strength: ${STRENGTH[score].label}`}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.meterBar, { backgroundColor: i <= score ? STRENGTH[score].color : colors.divider }]} />
              ))}
              <Text style={[styles.meterText, { color: STRENGTH[score].color }]}>{STRENGTH[score].label}</Text>
            </View>
          )}
        </View>
      </View>

      <Button title="Sign up" onPress={submit} loading={loading} style={authButtonStyle} />
      <View style={{ paddingBottom: spacing.lg }}>
        <AuthSwitch text="Already have an account?" action="Sign in" onPress={() => router.replace('/login')} />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1, minWidth: 0 },
  meterRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  meterBar: { flex: 1, height: 4, borderRadius: 2 },
  meterText: { fontFamily: fonts.medium, fontSize: 11, minWidth: 56, textAlign: 'right' },
});
