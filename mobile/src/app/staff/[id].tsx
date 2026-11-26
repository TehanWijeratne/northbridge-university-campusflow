import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { staffApi } from '@/api/services';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Button, Card, ErrorState, InfoRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { colors, spacing, type } from '@/theme';

export default function StaffDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const { data: s, loading, error, reload } = useApi(() => staffApi.get(id), [id]);

  if (loading) return <Screen header={<Header title="Staff profile" />}><LoadingState /></Screen>;
  if (error || !s) return <Screen header={<Header title="Staff profile" />}><ErrorState message={error?.message ?? 'Not found'} onRetry={reload} /></Screen>;

  const remove = async () => {
    const { ok } = await confirm({ title: 'Remove staff member?', message: `${s.fullName} will be removed from the directory and unassigned from any requests.`, confirmText: 'Remove', destructive: true });
    if (!ok) return;
    try {
      await staffApi.remove(id);
      toast('Staff member removed');
      router.back();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  };

  return (
    <Screen
      header={<Header title="Staff profile" />}
      footer={isAdmin ? (
        <Footer>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title="Remove" icon="trash-outline" variant="danger" onPress={remove} style={{ flex: 1 }} />
            <Button title="Edit profile" icon="create-outline" onPress={() => router.push({ pathname: '/admin/staff-form', params: { id } })} style={{ flex: 2 }} />
          </View>
        </Footer>
      ) : undefined}
    >
      <Card style={{ alignItems: 'center', gap: 4, paddingVertical: spacing.xxl }}>
        <Avatar name={`${s.firstName} ${s.lastName}`} uri={s.photo?.url} size={96} />
        <Text style={[type.h2, { marginTop: spacing.md, textAlign: 'center' }]}>{s.fullName}</Text>
        <Text style={[type.small, { textAlign: 'center' }]}>{s.jobTitle}</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
          <Badge label={s.department} tone="primary" icon="business-outline" />
          {!s.isActive && <Badge label="Inactive" tone="neutral" />}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title="Email" icon="mail-outline" variant="soft" onPress={() => Linking.openURL(`mailto:${s.email}`)} style={{ flex: 1 }} />
        {!!s.phone && <Button title="Call" icon="call-outline" variant="soft" onPress={() => Linking.openURL(`tel:${s.phone.replace(/\s/g, '')}`)} style={{ flex: 1 }} />}
      </View>

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <InfoRow icon="id-card-outline" label="Staff ID" value={s.staffId} />
        <InfoRow icon="mail-outline" label="Email" value={s.email} />
        <InfoRow icon="call-outline" label="Phone" value={s.phone || null} />
        <InfoRow icon="location-outline" label="Office" value={s.office || null} last />
      </Card>

      {!!s.bio && (
        <Card>
          <Text style={[type.h3, { marginBottom: 6 }]}>About</Text>
          <Text style={[type.body, { color: colors.textSecondary }]}>{s.bio}</Text>
        </Card>
      )}
    </Screen>
  );
}
