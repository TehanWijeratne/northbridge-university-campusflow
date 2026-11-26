import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { reservationApi } from '@/api/services';
import { FacilityImage } from '@/components/cards';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { Badge, Banner, Button, Card, ErrorState, InfoRow, ListRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDate, formatDateTime, formatMoney, formatTime, todayISO } from '@/lib/format';
import { colors, spacing, type } from '@/theme';

export default function ReservationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { confirm, toast } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const { data: r, setData, loading, error, reload } = useApi(() => reservationApi.get(id), [id]);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<unknown>, success: string) => {
    setBusy(key);
    try {
      const res = await fn();
      if (res && typeof res === 'object') setData(res as typeof r);
      toast(success);
      return true;
    } catch (e) {
      toast(toApiError(e).message, 'error');
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Screen header={<Header title="Reservation" />}><LoadingState /></Screen>;
  if (error || !r) return <Screen header={<Header title="Reservation" />}><ErrorState message={error?.message ?? 'Not found'} onRetry={reload} /></Screen>;

  const upcoming = r.date >= todayISO();
  const canCancel = upcoming && (r.status === 'Pending' || r.status === 'Approved');
  const hours = (Number(r.endTime.slice(0, 2)) * 60 + Number(r.endTime.slice(3)) - (Number(r.startTime.slice(0, 2)) * 60 + Number(r.startTime.slice(3)))) / 60;

  const approve = async () => {
    const { ok, text } = await confirm({ title: 'Approve booking?', message: `${r.user.name} will be notified that ${r.facility.name} is reserved.`, confirmText: 'Approve', input: { placeholder: 'Optional note for the student' } });
    if (ok) await run('approve', () => reservationApi.review(id, 'Approved', text || undefined), 'Reservation approved');
  };
  const reject = async () => {
    const { ok, text } = await confirm({ title: 'Reject booking?', message: 'Let the student know why.', confirmText: 'Reject', destructive: true, input: { placeholder: 'Reason (required)', required: true } });
    if (ok) await run('reject', () => reservationApi.review(id, 'Rejected', text), 'Reservation rejected');
  };
  const complete = async () => run('complete', () => reservationApi.review(id, 'Completed'), 'Marked as completed');
  const cancel = async () => {
    const { ok } = await confirm({ title: 'Cancel this booking?', message: 'The time slot will be released for others.', confirmText: 'Cancel booking', cancelText: 'Keep it', destructive: true });
    if (ok) await run('cancel', () => reservationApi.cancel(id), 'Reservation cancelled');
  };
  const remove = async () => {
    const { ok } = await confirm({ title: 'Delete record?', message: 'This permanently deletes the reservation record.', confirmText: 'Delete', destructive: true });
    if (ok && (await run('delete', () => reservationApi.remove(id), 'Reservation deleted'))) router.back();
  };

  const footer = isAdmin ? (
    r.status === 'Pending' ? (
      <Footer>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button title="Reject" icon="close" variant="danger" onPress={reject} loading={busy === 'reject'} style={{ flex: 1 }} />
          <Button title="Approve" icon="checkmark" onPress={approve} loading={busy === 'approve'} style={{ flex: 2 }} />
        </View>
      </Footer>
    ) : r.status === 'Approved' ? (
      <Footer>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button title="Cancel" variant="danger" onPress={cancel} loading={busy === 'cancel'} style={{ flex: 1 }} disabled={!canCancel} />
          <Button title="Mark completed" icon="checkmark-done" onPress={complete} loading={busy === 'complete'} style={{ flex: 2 }} />
        </View>
      </Footer>
    ) : (
      <Footer><Button title="Delete record" icon="trash-outline" variant="danger" onPress={remove} loading={busy === 'delete'} /></Footer>
    )
  ) : canCancel ? (
    <Footer>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title="Cancel booking" variant="danger" onPress={cancel} loading={busy === 'cancel'} style={{ flex: 1 }} />
        {r.status === 'Pending' && (
          <Button title="Edit" icon="create-outline" variant="soft" onPress={() => router.push({ pathname: '/book', params: { edit: id } })} style={{ flex: 1 }} />
        )}
      </View>
    </Footer>
  ) : null;

  return (
    <Screen header={<Header title="Reservation" subtitle={r.reference} />} footer={footer}>
      <Card padded={false} style={{ overflow: 'hidden' }} onPress={() => router.push(`/facility/${r.facility._id}`)}>
        <FacilityImage facility={r.facility} style={{ height: 130 }} rounded={0} />
        <View style={{ padding: spacing.lg, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text style={[type.h2, { flex: 1 }]}>{r.facility.name}</Text>
            <Badge label={r.status} />
          </View>
          <Text style={type.small}>{r.facility.building}{r.facility.location ? ` · ${r.facility.location}` : ''}</Text>
        </View>
      </Card>

      {r.status === 'Pending' && <Banner tone="warning" icon="hourglass-outline" text={isAdmin ? 'Waiting for your review.' : 'Your request is waiting for approval by Campus Facilities.'} />}
      {r.status === 'Approved' && !isAdmin && <Banner tone="success" icon="checkmark-circle" text="You're booked! Please arrive on time and leave the space tidy." />}
      {!!r.adminNote && <Banner tone={r.status === 'Rejected' ? 'danger' : 'info'} icon="chatbox-ellipses-outline" text={`Note from administrator: ${r.adminNote}`} />}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <InfoRow icon="calendar-outline" label="Date" value={formatDate(r.date, { weekday: true, year: true })} />
        <InfoRow icon="time-outline" label="Time" value={`${formatTime(r.startTime)} – ${formatTime(r.endTime)} (${hours} h)`} />
        <InfoRow icon="create-outline" label="Purpose" value={r.purpose} />
        <InfoRow icon="people-outline" label="Attendees" value={`${r.attendees} of ${r.facility.capacity} max`} />
        <InfoRow icon="person-outline" label="Booked by" value={`${r.user.name}${r.user.studentId ? ` · ${r.user.studentId}` : ''}`} />
        <InfoRow icon="receipt-outline" label="Requested" value={formatDateTime(r.createdAt)} last />
      </Card>

      {r.payment && (
        <Card padded={false}>
          <ListRow
            icon="wallet-outline"
            iconBg={colors.accentSoft}
            iconColor={colors.accentInk}
            title={`Booking fee · ${formatMoney(r.payment.amount, r.payment.currency)}`}
            subtitle={r.payment.reference}
            right={<Badge label={r.payment.status} />}
            onPress={() => router.push(`/payment/${r.payment!._id}`)}
            last
          />
        </Card>
      )}
    </Screen>
  );
}
