import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { visitorApi } from '@/api/services';
import { Logo } from '@/components/Brand';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { Badge, Banner, Button, Card, ErrorState, InfoRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDate, formatDateTime, formatTime, todayISO } from '@/lib/format';
import { colors, fonts, gradients, radius, spacing } from '@/theme';

export default function VisitorDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const { data: v, setData, loading, error, reload } = useApi(() => visitorApi.get(id), [id]);
  const [busy, setBusy] = useState<string | null>(null);

  if (loading) return <Screen header={<Header title="Visitor" />}><LoadingState /></Screen>;
  if (error || !v) return <Screen header={<Header title="Visitor" />}><ErrorState message={error?.message ?? 'Not found'} onRetry={reload} /></Screen>;

  const act = async (key: string, fn: () => Promise<typeof v>, msg: string) => {
    setBusy(key);
    try {
      setData(await fn());
      toast(msg);
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const reject = async () => {
    const { ok, text } = await confirm({ title: 'Reject visitor?', confirmText: 'Reject', destructive: true, input: { placeholder: 'Reason (shown to the requester)', required: true } });
    if (ok) await act('reject', () => visitorApi.review(id, 'Rejected', text), 'Visitor rejected');
  };
  const remove = async () => {
    const { ok } = await confirm({ title: isAdmin ? 'Delete visitor record?' : 'Withdraw request?', confirmText: isAdmin ? 'Delete' : 'Withdraw', destructive: true });
    if (!ok) return;
    try {
      await visitorApi.remove(id);
      toast(isAdmin ? 'Visitor record deleted' : 'Request withdrawn');
      router.back();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  };

  const host = v.hostType === 'Self'
    ? `${v.registeredBy.name} (student)`
    : v.hostType === 'Staff' && v.hostStaff
      ? `${v.hostStaff.title} ${v.hostStaff.firstName} ${v.hostStaff.lastName} · ${v.hostStaff.department}`
      : v.hostDepartment;
  const isToday = v.visitDate === todayISO();
  const editHref = { pathname: isAdmin ? '/admin/visitor-form' : '/new-visitor', params: { edit: id } } as const;

  let footer = null;
  if (isAdmin) {
    if (v.status === 'Pending') {
      footer = (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button title="Reject" icon="close" variant="danger" onPress={reject} loading={busy === 'reject'} style={{ flex: 1 }} />
          <Button title="Approve" icon="checkmark" onPress={() => act('approve', () => visitorApi.review(id, 'Approved'), 'Visitor approved')} loading={busy === 'approve'} style={{ flex: 2 }} />
        </View>
      );
    } else if (v.status === 'Approved') {
      footer = (
        <Button
          title={isToday ? 'Check in at gate' : `Check-in opens on ${formatDate(v.visitDate)}`}
          icon="enter-outline"
          disabled={!isToday}
          onPress={() => act('in', () => visitorApi.checkIn(id), `${v.visitorName} checked in`)}
          loading={busy === 'in'}
        />
      );
    } else if (v.status === 'Checked In') {
      footer = <Button title="Check out" icon="exit-outline" variant="accent" onPress={() => act('out', () => visitorApi.checkOut(id), `${v.visitorName} checked out`)} loading={busy === 'out'} />;
    } else {
      footer = <Button title="Delete record" icon="trash-outline" variant="danger" onPress={remove} />;
    }
  } else if (v.status === 'Pending') {
    footer = (
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title="Withdraw" variant="danger" onPress={remove} style={{ flex: 1 }} />
        <Button title="Edit" icon="create-outline" variant="soft" onPress={() => router.push(editHref)} style={{ flex: 1 }} />
      </View>
    );
  }

  const showPass = v.status === 'Approved' || v.status === 'Checked In';

  return (
    <Screen header={<Header title="Visitor" subtitle={v.passCode} right={isAdmin && (v.status === 'Pending' || v.status === 'Approved') ? <Button title="Edit" size="sm" variant="ghost" full={false} onPress={() => router.push(editHref)} /> : undefined} />} footer={footer ? <Footer>{footer}</Footer> : undefined}>
      {/* Digital visitor pass */}
      <LinearGradient colors={showPass ? gradients.primary : (['#9A94AD', '#6F6A80'] as const)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pass}>
        <View style={styles.passTop}>
          <Logo size={38} inverted />
          <View style={{ flex: 1 }}>
            <Text style={styles.passUni}>NORTHBRIDGE UNIVERSITY</Text>
            <Text style={styles.passLabel}>Visitor pass</Text>
          </View>
          <Badge label={v.status} style={{ backgroundColor: 'rgba(255,255,255,0.95)' }} />
        </View>
        <Text style={styles.passName}>{v.visitorName}</Text>
        <Text style={styles.passMeta}>{formatDate(v.visitDate, { weekday: true, year: true })} · arriving {formatTime(v.expectedArrival)}</Text>
        <View style={styles.passCode}>
          <Ionicons name="qr-code-outline" size={22} color={colors.primary} />
          <Text style={styles.passCodeText}>{v.passCode}</Text>
        </View>
        <Text style={styles.passHint}>{showPass ? 'Show this code at the Main Gate Lodge' : v.status === 'Pending' ? 'Pass activates once approved by Campus Security' : 'This pass is no longer valid'}</Text>
      </LinearGradient>

      {!!v.adminNote && <Banner tone={v.status === 'Rejected' ? 'danger' : 'info'} icon="chatbox-ellipses-outline" text={`Campus Security: ${v.adminNote}`} />}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <InfoRow icon="call-outline" label="Phone" value={v.phone} />
        <InfoRow icon="mail-outline" label="Email" value={v.email || null} />
        <InfoRow icon="card-outline" label="ID / passport" value={v.idNumber || null} />
        <InfoRow icon="chatbox-outline" label="Purpose" value={v.purpose} />
        <InfoRow icon="home-outline" label="Visiting" value={host} />
        <InfoRow icon="car-outline" label="Vehicle" value={v.vehicleNumber || null} />
        <InfoRow icon="person-circle-outline" label="Registered by" value={`${v.registeredBy.name}${v.registeredBy.role === 'admin' ? ' (admin)' : ''}`} />
        <InfoRow icon="enter-outline" label="Checked in" value={v.checkInAt ? formatDateTime(v.checkInAt) : null} />
        <InfoRow icon="exit-outline" label="Checked out" value={v.checkOutAt ? formatDateTime(v.checkOutAt) : null} last />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pass: { borderRadius: radius.xl, padding: spacing.xl, gap: 4 },
  passTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  passUni: { color: '#fff', fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1 },
  passLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 12 },
  passName: { color: '#fff', fontFamily: fonts.semibold, fontSize: 22 },
  passMeta: { color: 'rgba(255,255,255,0.85)', fontFamily: fonts.regular, fontSize: 13 },
  passCode: { marginTop: spacing.lg, backgroundColor: '#fff', borderRadius: radius.md, paddingVertical: spacing.md, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  passCodeText: { fontFamily: fonts.bold, fontSize: 22, letterSpacing: 3, color: colors.primary },
  passHint: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 12, textAlign: 'center', marginTop: spacing.sm },
});
