import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dashboardApi } from '@/api/services';
import { Logo } from '@/components/Brand';
import { useResponsive } from '@/lib/layout';
import { ReservationQuickActions } from '@/components/QuickActions';
import { ReservationCard } from '@/components/cards';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, EmptyState, ErrorState, IconButton, ListRow, LoadingState, SectionHeader, StatTile } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { compactMoney, dayShort, formatDate, fromISODate, relativeDay, timeAgo } from '@/lib/format';
import { colors, fonts, gradients, radius, spacing, type } from '@/theme';

/** Administrative dashboard - campus activity at a glance. */
export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => dashboardApi.admin());

  const { wide } = useResponsive();
  const pendingTotal = data ? data.counts.pendingReservations + data.counts.pendingVisitors : 0;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingBottom: TAB_BAR_SPACE, gap: spacing.xl }}>
      <View style={styles.topBar}>
        {!wide && <Logo size={40} />}
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>{formatDate(new Date(), { weekday: true })}</Text>
          <Text style={type.h3}>Admin console</Text>
        </View>
        <IconButton icon="notifications-outline" label="Pending approvals" badge={pendingTotal} onPress={() => router.push('/admin/bookings')} />
        <Pressable onPress={() => router.push('/admin/profile')} accessibilityRole="button" accessibilityLabel="Profile">
          <Avatar name={user?.name ?? '?'} uri={user?.avatar?.url} size={40} />
        </Pressable>
      </View>

      {loading ? (
        <LoadingState label="Loading campus activity…" />
      ) : error || !data ? (
        <ErrorState message={error?.message ?? 'Unknown error'} onRetry={reload} />
      ) : (
        <>
          {/* What needs the admin first: pending items, actionable in place */}
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Needs your approval" action={data.counts.pendingReservations ? `See all ${data.counts.pendingReservations}` : undefined} onAction={() => router.push('/admin/bookings')} style={{ marginBottom: 0 }} />
            {data.recentReservations.length === 0 && !data.counts.pendingVisitors && !data.counts.highPriority ? (
              <Card><EmptyState compact icon="checkmark-done-circle-outline" title="All caught up" message="No bookings or visitors waiting for review." /></Card>
            ) : (
              <>
                {data.recentReservations.slice(0, 3).map((r) => (
                  <ReservationCard key={r._id} reservation={r} showUser onPress={() => router.push(`/reservation/${r._id}`)} actions={r.status === 'Pending' ? <ReservationQuickActions reservation={r} onDone={refresh} /> : undefined} />
                ))}
                {(data.counts.pendingVisitors > 0 || data.counts.highPriority > 0) && (
                  <Card padded={false}>
                    {data.counts.pendingVisitors > 0 && (
                      <ListRow icon="id-card-outline" iconColor={colors.warning} iconBg={colors.warningSoft} title={`${data.counts.pendingVisitors} visitor${data.counts.pendingVisitors === 1 ? '' : 's'} waiting for approval`} subtitle="Visitor desk" onPress={() => router.push('/admin/visitors')} last={!data.counts.highPriority} />
                    )}
                    {data.counts.highPriority > 0 && (
                      <ListRow icon="flag-outline" iconColor={colors.danger} iconBg={colors.dangerSoft} title={`${data.counts.highPriority} high-priority request${data.counts.highPriority === 1 ? '' : 's'}`} subtitle="Maintenance & complaints" onPress={() => router.push('/admin/requests')} last />
                    )}
                  </Card>
                )}
              </>
            )}
          </View>

          {/* Campus money (gold highlight for the overdue figure) */}
          <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.heroCircle} />
            <Text style={styles.heroLabel}>Fees collected</Text>
            <Text style={styles.heroValue}>{compactMoney(data.payments.collected)}</Text>
            <View style={{ flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md }}>
              <HeroStat label="Outstanding" value={compactMoney(data.payments.outstanding)} />
              <HeroStat label="Overdue" value={compactMoney(data.payments.overdue)} accent />
            </View>
            <Pressable onPress={() => router.push('/admin/payments')} style={styles.heroLink} accessibilityRole="button">
              <Text style={styles.heroLinkText}>View payments</Text>
              <Ionicons name="arrow-forward" size={14} color={colors.primary} />
            </Pressable>
          </LinearGradient>

          {/* 2x2 on phones, one row of four on desktop */}
          <View style={wide ? styles.grid : { gap: spacing.md }}>
          <View style={[styles.grid, wide && { flex: 1 }]}>
            <StatTile icon="calendar" label="Pending bookings" value={data.counts.pendingReservations} tone="warning" hint={`${data.counts.todaysReservations} approved today`} onPress={() => router.push('/admin/bookings')} />
            <StatTile icon="construct" label="Open requests" value={data.counts.openComplaints} tone="info" hint={data.counts.highPriority ? `${data.counts.highPriority} high priority` : 'No urgent issues'} onPress={() => router.push('/admin/requests')} />
          </View>
          <View style={[styles.grid, wide && { flex: 1 }]}>
            <StatTile icon="id-card" label="Visitors today" value={data.counts.visitorsToday} tone="success" hint={`${data.counts.visitorsOnCampus} on campus now`} onPress={() => router.push('/admin/visitors')} />
            <StatTile icon="business" label="Facilities open" value={`${data.counts.availableFacilities}/${data.counts.facilities}`} tone="primary" hint={`${data.counts.students} students · ${data.counts.staff} staff`} onPress={() => router.push('/admin/facilities')} />
          </View>
          </View>

          <Card>
            <SectionHeader title="Bookings · next 7 days" />
            <WeekChart days={data.reservationsNext7Days} />
          </Card>

          <View>
            <SectionHeader title="Latest open requests" action="See all" onAction={() => router.push('/admin/requests')} />
            {data.recentComplaints.length === 0 ? (
              <Card><EmptyState compact icon="happy-outline" title="No open requests" /></Card>
            ) : (
              <Card padded={false}>
                {data.recentComplaints.map((c, i) => (
                  <Pressable key={c._id} onPress={() => router.push(`/request/${c._id}`)} style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { backgroundColor: colors.surfaceAlt }]} accessibilityRole="button">
                    <View style={[styles.reqIcon, { backgroundColor: c.type === 'Maintenance' ? colors.infoSoft : colors.accentSoft }]}>
                      <Ionicons name={c.type === 'Maintenance' ? 'construct-outline' : 'chatbubble-ellipses-outline'} size={18} color={c.type === 'Maintenance' ? colors.info : colors.accentInk} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={type.bodyMedium} numberOfLines={1}>{c.title}</Text>
                      <Text style={type.small} numberOfLines={1}>{c.user.name} · {timeAgo(c.createdAt)}</Text>
                    </View>
                    <Badge label={c.priority} />
                  </Pressable>
                ))}
              </Card>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

function HeroStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View>
      <Text style={styles.heroStatLabel}>{label}</Text>
      <Text style={[styles.heroStatValue, accent && { color: colors.accent }]}>{value}</Text>
    </View>
  );
}

/** Minimal bar chart built from Views (no chart library needed). */
function WeekChart({ days }: { days: { date: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <View style={styles.chart} accessibilityLabel={`Bookings per day: ${days.map((d) => `${relativeDay(d.date)} ${d.count}`).join(', ')}`}>
      {days.map((d, i) => (
        <View key={d.date} style={styles.chartCol}>
          <Text style={[type.caption, { color: d.count ? colors.text : colors.textMuted }]}>{d.count}</Text>
          <View style={styles.chartTrack}>
            <View style={[styles.chartBar, { height: `${(d.count / max) * 100}%`, backgroundColor: i === 0 ? colors.accent : colors.primary }]} />
          </View>
          <Text style={[type.caption, i === 0 && { color: colors.primary, fontFamily: fonts.semibold }]}>{i === 0 ? 'Today' : dayShort(fromISODate(d.date))}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hero: { borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden' },
  heroCircle: { position: 'absolute', right: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255,255,255,0.07)' },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.medium, fontSize: 13 },
  heroValue: { color: '#fff', fontFamily: fonts.semibold, fontSize: 34, marginTop: 2 },
  heroStatLabel: { color: 'rgba(255,255,255,0.7)', fontFamily: fonts.regular, fontSize: 12 },
  heroStatValue: { color: '#fff', fontFamily: fonts.semibold, fontSize: 16 },
  heroLink: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill },
  heroLinkText: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 12 },
  grid: { flexDirection: 'row', gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, paddingHorizontal: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  reqIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, height: 150 },
  chartCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  chartTrack: { flex: 1, width: '70%', backgroundColor: colors.primarySoft, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  chartBar: { width: '100%', borderRadius: 8, minHeight: 4 },
});
