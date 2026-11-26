import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { Logo } from '@/components/Brand';
import { Header, Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { Banner, Button, Segmented } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';
import { colors, spacing, type } from '@/theme';

type Portal = 'student' | 'admin';

export default function Login() {
  const { signIn } = useAuth();
  const { toast } = useFeedback();
  const [portal, setPortal] = useState<Portal>('student');
  const [values, setValues] = useState({ email: '', password: '' });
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
      const user = await signIn(values.email.trim(), values.password);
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

  const fillDemo = () =>
    setValues(portal === 'admin'
      ? { email: 'admin@northbridge.edu', password: 'Admin@12345' }
      : { email: 'peter.jackson@student.northbridge.edu', password: 'Student@123' });

  return (
    <Screen header={<Header title="" />} contentStyle={{ paddingTop: 0 }}>
      <View style={{ alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm }}>
        <Logo size={64} />
        <Text style={[type.h1, { textAlign: 'center' }]}>Welcome back</Text>
        <Text style={[type.small, { textAlign: 'center' }]}>Sign in to CampusFlow with your Northbridge account</Text>
      </View>

      <Segmented
        value={portal}
        onChange={(p) => { setPortal(p); setFormError(''); }}
        options={[{ value: 'student', label: 'Student' }, { value: 'admin', label: 'Administrator' }]}
      />

      <View style={styles.form}>
        {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
        <TextField
          label="University email"
          icon="mail-outline"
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
          icon="lock-closed-outline"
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
        <Button title={portal === 'admin' ? 'Sign in to admin console' : 'Sign in'} onPress={submit} loading={loading} />
        {__DEV__ && (
          <Pressable onPress={fillDemo} style={{ alignSelf: 'center' }} accessibilityRole="button">
            <Text style={[type.smallMedium, { color: colors.primary }]}>Use demo {portal} account</Text>
          </Pressable>
        )}
      </View>

      {portal === 'student' ? (
        <Text style={[type.small, { textAlign: 'center' }]}>
          New to Northbridge?{' '}
          <Link href="/register" replace style={{ color: colors.primary, fontFamily: 'Poppins_600SemiBold' }}>Create an account</Link>
        </Text>
      ) : (
        <Text style={[type.small, { textAlign: 'center' }]}>
          Administrator accounts are issued by Northbridge IT Services.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
