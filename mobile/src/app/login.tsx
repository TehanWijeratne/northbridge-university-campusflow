import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { AuthShell } from '@/components/AuthShell';
import { AuthHero, AuthSwitch, authButtonStyle, Checkbox } from '@/components/AuthParts';
import { TextField } from '@/components/ui/forms';
import { Banner, Button } from '@/components/ui/primitives';
import { API_CONFIG_PROBLEM, BRAND } from '@/config';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';
import { fonts, spacing, university } from '@/theme';

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { toast, confirm } = useFeedback();
  const [values, setValues] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, { email: [rules.required('Email'), rules.email()], password: [rules.required('Password')] });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;
    setLoading(true);
    try {
      // Students and administrators share this form; the role on the account decides which app opens.
      const user = await signIn(values.email.trim(), values.password, remember);
      toast(`Welcome back, ${user.name.split(' ')[0]}!`);
      // No navigation here: the Stack.Protected guards in app/_layout.tsx switch screens when the user changes.
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      setErrors(err.fields);
    } finally {
      setLoading(false);
    }
  };

  // There is no self-service reset (that needs an email service), so explain the real process.
  const forgot = () =>
    confirm({
      title: 'Forgot your password?',
      message: `Password resets are handled by the Northbridge IT Service Desk. Visit the desk in the Library foyer or email ${BRAND.supportEmail} with your student ID.`,
      confirmText: 'Got it',
      cancelText: 'Close',
    });

  return (
    <AuthShell>
      <AuthHero title="Sign in" subtitle="Sign in to your CampusFlow account" />

      <View style={styles.form}>
        {!!API_CONFIG_PROBLEM && <Banner tone="warning" icon="warning-outline" text={API_CONFIG_PROBLEM} />}
        {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
        <TextField
          variant="university"
          label="University email"
          required
          placeholder="name@student.northbridge.edu"
          value={values.email}
          onChangeText={set('email')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <TextField
          variant="university"
          label="Password"
          required
          placeholder="Enter your password"
          value={values.password}
          onChangeText={set('password')}
          error={errors.password}
          secure
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={submit}
          returnKeyType="go"
        />
        <View style={styles.row}>
          <Checkbox checked={remember} onChange={setRemember} label="Remember me" />
          <Pressable onPress={forgot} hitSlop={8} accessibilityRole="button">
            <Text style={styles.forgot}>Forgot password?</Text>
          </Pressable>
        </View>
      </View>

      <Button title="Sign in" onPress={submit} loading={loading} style={authButtonStyle} />
      <Text style={styles.note}>Staff and administrators sign in here with their university account.</Text>

      <View style={styles.bottom}>
        <AuthSwitch text="Don't have an account?" action="Sign up" onPress={() => router.replace('/register')} />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -spacing.xs },
  forgot: { fontFamily: fonts.semibold, fontSize: 13, color: university.crimson },
  note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: university.slate, textAlign: 'center', marginTop: -spacing.sm },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingBottom: spacing.lg },
});
