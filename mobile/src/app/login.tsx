import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { AuthShell } from '@/components/AuthShell';
import { AuthHero, AuthSwitch, Checkbox } from '@/components/AuthParts';
import { TextField } from '@/components/ui/forms';
import { Banner, Button, Segmented } from '@/components/ui/primitives';
import { API_CONFIG_PROBLEM, BRAND } from '@/config';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';
import { colors, fonts, spacing, type } from '@/theme';

type Portal = 'student' | 'admin';

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { toast, confirm } = useFeedback();
  const [portal, setPortal] = useState<Portal>('student');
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
      const user = await signIn(values.email.trim(), values.password, remember);
      if (user.role !== portal) toast(`Signed in as ${user.role === 'admin' ? 'an administrator' : 'a student'}`, 'info');
      else toast(`Welcome back, ${user.name.split(' ')[0]}!`);
      // Navigation happens automatically: the Stack.Protected guards react to the new user.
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

  // Development only: fills a demo email. Passwords are never stored in the app (see README > Demo accounts).
  const fillDemo = () =>
    setValues((v) => ({ ...v, email: portal === 'admin' ? 'admin@northbridge.edu' : 'peter.jackson@student.northbridge.edu' }));

  return (
    <AuthShell>
      <AuthHero title="Welcome back" subtitle="Sign in to access your CampusFlow account" />

      <Segmented
        value={portal}
        onChange={(p) => { setPortal(p); setFormError(''); }}
        options={[{ value: 'student', label: 'Student' }, { value: 'admin', label: 'Administrator' }]}
      />

      <View style={styles.form}>
        {!!API_CONFIG_PROBLEM && <Banner tone="warning" icon="warning-outline" text={API_CONFIG_PROBLEM} />}
        {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
        <TextField
          label="University email"
          placeholder={portal === 'admin' ? 'name@northbridge.edu' : 'name@student.northbridge.edu'}
          value={values.email}
          onChangeText={set('email')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <TextField
          label="Password"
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

      <Button title={portal === 'admin' ? 'Sign in to admin console' : 'Sign in'} onPress={submit} loading={loading} />

      {__DEV__ && (
        <Pressable onPress={fillDemo} style={styles.demo} accessibilityRole="button">
          <Text style={[type.smallMedium, { color: colors.accentInk }]}>Fill demo {portal} email</Text>
        </Pressable>
      )}

      <View style={styles.bottom}>
        {portal === 'student' ? (
          <AuthSwitch text="Don't have an account?" action="Create an account" onPress={() => router.replace('/register')} />
        ) : (
          <Text style={[type.small, { textAlign: 'center' }]}>Administrator accounts are issued by Northbridge IT Services.</Text>
        )}
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  forgot: { fontFamily: fonts.medium, fontSize: 13, color: colors.primary },
  demo: { alignSelf: 'center', backgroundColor: colors.accentSoft, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, marginTop: -spacing.sm },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingBottom: spacing.lg },
});
