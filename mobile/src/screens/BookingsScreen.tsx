import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { reservationApi } from '@/api/services';
import type { ReservationStatus } from '@/api/types';
import { ReservationQuickActions } from '@/components/QuickActions';
import { ReservationCard, ReservationTimelineItem } from '@/components/cards';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { HeaderAdd, PageTitle } from '@/components/ui/Screen';
import { DateStrip } from '@/components/ui/forms';
import { ChipRow, EmptyState, ErrorState, LoadingState, Segmented, SectionHeader } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { fromISODate, relativeDay, todayISO } from '@/lib/format';
import { colors, fonts, spacing, type } from '@/theme';

const STATUSES: ReservationStatus[] = ['Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed'];

/** Module 2 - "My bookings" for students, booking queue for administrators. */
export default function BookingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [view, setView] = useState<'calendar' | 'list'>(isAdmin ? 'list' : 'calendar');
  const [day, setDay] = useState(todayISO());
  const [status, setStatus] = useState<ReservationStatus | ''>(isAdmin ? 'Pending' : '');

  const upcoming = useApi(() => reservationApi.list({ scope: 'upcoming' }), []);
  const list = useApi(() => reservationApi.list({ status }), [status]);

  const active = view === 'calendar' ? upcoming : list;
  const marked = useMemo(
    () => new Set((upcoming.data ?? []).filter((r) => r.status === 'Pending' || r.status === 'Approved').map((r) => r.date)),
    [upcoming.data],
  );
  const dayItems = (upcoming.data ?? []).filter((r) => r.date === day && r.status !== 'Cancelled' && r.status !== 'Rejected');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <PageTitle
        title={isAdmin ? 'Reservations' : 'My bookings'}
        subtitle={isAdmin ? 'Review and manage facility bookings' : 'Your facility reservations'}
        right={!isAdmin ? <HeaderAdd label="Book" accessibilityLabel="Book a facility" onPress={() => router.push('/facilities')} /> : undefined}
      />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
        <Segmented value={view} onChange={setView} options={[{ value: 'calendar', label: 'Calendar' }, { value: 'list', label: isAdmin ? 'Queue' : 'All bookings' }]} />
      </View>

      {view === 'calendar' ? (
        <View style={{ paddingBottom: spacing.md }}>
          {/* Big date header (reference: Schedule screen) */}
          <View style={styles.dateHead}>
            <Text style={styles.dateNum}>{String(fromISODate(day).getDate()).padStart(2, '0')}</Text>
            <View>
              <Text style={type.bodyMedium}>{fromISODate(day).toLocaleDateString('en-US', { weekday: 'long' })}</Text>
              <Text style={type.small}>{fromISODate(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
            </View>
            <View style={{ flex: 1 }} />
            <Text style={styles.dayCount}>{dayItems.length} booking{dayItems.length === 1 ? '' : 's'}</Text>
          </View>
          <DateStrip value={day} onChange={setDay} marked={marked} />
        </View>
      ) : (
        <View style={{ paddingBottom: spacing.md }}>
          <ChipRow options={STATUSES} value={status} onChange={setStatus} />
        </View>
      )}

      {active.loading ? (
        <LoadingState />
      ) : active.error ? (
        <ErrorState message={active.error.message} onRetry={active.reload} />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: TAB_BAR_SPACE, gap: view === 'list' ? spacing.md : 0 }}
          refreshControl={<RefreshControl refreshing={active.refreshing} onRefresh={active.refresh} tintColor={colors.primary} />}
        >
          {view === 'calendar' ? (
            <>
              <SectionHeader title={relativeDay(day)} />
              {dayItems.length === 0 ? (
                <EmptyState
                  compact
                  icon="calendar-clear-outline"
                  title="No bookings this day"
                  message={isAdmin ? 'No facility bookings are scheduled.' : 'Dots on the calendar show days with bookings.'}
                  action={isAdmin ? undefined : 'Book a facility'}
                  onAction={() => router.push('/facilities')}
                />
              ) : (
                dayItems.map((r, i) => (
                  <ReservationTimelineItem key={r._id} reservation={r} showUser={isAdmin} last={i === dayItems.length - 1} onPress={() => router.push(`/reservation/${r._id}`)} />
                ))
              )}
            </>
          ) : (list.data ?? []).length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title={status ? `No ${status.toLowerCase()} bookings` : 'No bookings yet'}
              message={isAdmin && status === 'Pending' ? 'All caught up — nothing waiting for review.' : undefined}
              action={!isAdmin ? 'Browse facilities' : undefined}
              onAction={() => router.push('/facilities')}
            />
          ) : (
            (list.data ?? []).map((r) => (
              <ReservationCard
                key={r._id}
                reservation={r}
                showUser={isAdmin}
                onPress={() => router.push(`/reservation/${r._id}`)}
                actions={isAdmin && r.status === 'Pending' ? <ReservationQuickActions reservation={r} onDone={() => { list.refresh(); upcoming.refresh(); }} /> : undefined}
              />
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dateHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  dateNum: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46, color: colors.text, letterSpacing: -1 },
  dayCount: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary, backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
});
