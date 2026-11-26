import { useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError } from '@/api/client';
import { authApi } from '@/api/services';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { FormSection, TextField } from '@/components/ui/forms';
import { Banner, Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';

export default function ChangePassword() {
  const router = useRouter();
  const { applyAuth } = useAuth();
  const { toast } = useFeedback();
  const [values, setValues] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof values) => (v: string) => setValues((s) => ({ ...s, [k]: v }));

  const save = async () => {
    const errs = validate(values, {
      current: [rules.required('Current password')],
      next: [rules.password(), (v) => (v === values.current ? 'Choose a different password' : null)],
      confirm: [(v) => (v === values.next ? null : 'Passwords do not match')],
    });
    setErrors(errs);
    if (hasErrors(errs)) return;
    setSaving(true);
    try {
      await applyAuth(await authApi.changePassword(values.current, values.next));
      toast('Password changed');
      router.back();
    } catch (e) {
      const err = toApiError(e);
      setErrors({ current: err.fields.currentPassword, next: err.fields.newPassword });
      if (!err.fields.currentPassword && !err.fields.newPassword) toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen header={<Header title="Change password" />} footer={<Footer><Button title="Update password" onPress={save} loading={saving} /></Footer>}>
      <Banner icon="shield-checkmark-outline" text="Use at least 8 characters including a letter and a number. Never share your password." />
      <FormSection>
        <TextField label="Current password" required secure icon="lock-closed-outline" value={values.current} onChangeText={set('current')} error={errors.current} />
        <TextField label="New password" required secure icon="key-outline" value={values.next} onChangeText={set('next')} error={errors.next} />
        <TextField label="Confirm new password" required secure icon="key-outline" value={values.confirm} onChangeText={set('confirm')} error={errors.confirm} />
      </FormSection>
    </Screen>
  );
}
