import { useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError, type LocalImage } from '@/api/client';
import { authApi } from '@/api/services';
import { FACULTIES } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { FormSection, ImageField, SelectField, TextField } from '@/components/ui/forms';
import { Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { hasErrors, rules, validate } from '@/lib/validation';

export default function EditProfile() {
  const router = useRouter();
  const { user, setUser } = useAuth();
  const { toast } = useFeedback();
  const [values, setValues] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', faculty: user?.faculty ?? '' });
  const [avatar, setAvatar] = useState<LocalImage | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof values) => (v: string) => setValues((s) => ({ ...s, [k]: v }));

  const save = async () => {
    const errs = validate(values, { name: [rules.required('Name'), rules.minLength(2, 'Name')], phone: [rules.phone(true)] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    setSaving(true);
    try {
      const updated = await authApi.updateProfile(
        { name: values.name.trim(), phone: values.phone.trim() || undefined, faculty: user?.role === 'student' ? values.faculty || undefined : undefined },
        avatar,
      );
      setUser(updated);
      toast('Profile updated');
      router.back();
    } catch (e) {
      const err = toApiError(e);
      setErrors(err.fields);
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen header={<Header title="Edit profile" />} footer={<Footer><Button title="Save changes" onPress={save} loading={saving} /></Footer>}>
      <ImageField shape="round" label="Change photo" imageUri={avatar?.uri ?? user?.avatar?.url} onPick={setAvatar} onError={(m) => toast(m, 'error')} />
      <FormSection>
        <TextField label="Full name" required icon="person-outline" value={values.name} onChangeText={set('name')} error={errors.name} />
        <TextField label="Phone" icon="call-outline" keyboardType="phone-pad" value={values.phone} onChangeText={set('phone')} error={errors.phone} placeholder="+1 555 010 0000" />
        {user?.role === 'student' && <SelectField label="Faculty" icon="school-outline" value={values.faculty} onChange={set('faculty')} options={FACULTIES} />}
        <TextField label="Email" icon="mail-outline" value={user?.email} editable={false} hint="Contact IT Services to change your university email" />
      </FormSection>
    </Screen>
  );
}
