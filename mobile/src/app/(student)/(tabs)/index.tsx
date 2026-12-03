import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { dashboardApi, newsApi } from '@/api/services';
import type { StudentDashboard } from '@/api/types';
import { Logo } from '@/components/Brand';
import { useResponsive } from '@/lib/layout';
import { DateTile, NewsCard } from '@/components/news';
import { useState } from 'react';
import { FacilityImage, FacilityMiniCard, ReservationTimelineItem } from '@/components/cards';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, IconButton, LoadingState, SectionHeader, Segmented, type IconName } from '@/components/ui/primitives';
import { BRAND } from '@/config';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { formatDate, formatMoney, formatTime, relativeDay } from '@/lib/format';
import { colors, fonts, gradients, radius, shadow, spacing, type } from '@/theme';

const QUICK_ACTIONS: { icon: IconName; label: string; href: Href }[] = [
  { icon: 'calendar-outline', label: 'Book', href: '/facilities' },
  { icon: 'construct-outline', label: 'Report', href: '/new-request' },
  { icon: 'id-card-outline', label: 'Visitor', href: '/new-visitor' },
  { icon: 'wallet-outline', label: 'Pay', href: '/payments' },
];

export default function StudentHome() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => dashboardApi.student());
  const { wide } = useResponsive();
  const [feed, setFeed] = useState<'News' | 'Event'>('News');
  const news = useApi(() => newsApi.list({ type: feed, scope: feed === 'Event' ? 'upcoming' : undefined, limit: 3 }), [feed]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingHorizontal: 0, paddingBottom: TAB_BAR_SPACE, gap: spacing.xl }}>
      <View style={styles.topBar}>
        {!wide && <Logo size={40} />}
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>{BRAND.university}</Text>
          <Text style={type.h3} numberOfLines={1}>{formatDate(new Date(), { weekday: true })}</Text>
        </View>
        <IconButton icon="search" label="Search facilities" onPress={() => router.push('/facilities')} />
        <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profile">
          <Avatar name={user?.name ?? '?'} uri={user?.avatar?.url} size={40} />
        </Pressable>
      </View>

      {loading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState message={error?.message ?? 'Unknown error'} onRetry={reload} />
      ) : (
        <>
          {/* Next up: the one thing on the student's plate */}
          <View style={styles.px}>
            <NextUp data={data} onOpen={(href) => router.push(href)} />
          </View>

          <View style={[styles.px, styles.quickRow, wide && { gap: spacing.md }]}>
            {QUICK_ACTIONS.map((a) => (
              <Pressable key={a.label} onPress={() => router.push(a.href)} style={({ pressed }) => [styles.quick, wide && styles.quickWide, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                <View style={styles.quickIcon}>
                  <Ionicons name={a.icon} size={22} color={colors.primary} />
                </View>
                <Text style={type.smallMedium}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.px, { flexDirection: 'row', gap: spacing.md }]}>
            <Card style={{ flex: 1 }} onPress={() => router.push('/payments')}>
              <View style={styles.summaryHead}>
                <Ionicons name="wallet-outline" size={16} color={colors.textMuted} />
                <Text style={type.caption}>Payments due</Text>
              </View>
              <Text style={[type.h2, styles.figure]}>{formatMoney(data.paymentsDue.total, data.paymentsDue.currency)}</Text>
              <Text style={type.small}>{data.paymentsDue.count ? `${data.paymentsDue.count} outstanding` : 'All settled'}</Text>
            </Card>
            <Card style={{ flex: 1 }} onPress={() => router.push('/requests')}>
              <View style={styles.summaryHead}>
                <Ionicons name="construct-outline" size={16} color={colors.textMuted} />
                <Text style={type.caption}>Open requests</Text>
              </View>
              <Text style={[type.h2, styles.figure]}>{data.counts.openRequests}</Text>
              <Text style={type.small}>{data.counts.upcomingVisitors} visitor{data.counts.upcomingVisitors === 1 ? '' : 's'} expected</Text>
            </Card>
          </View>

          {/* Later bookings (the first one is already in Next up) */}
          {data.upcomingReservations.length > 1 && (
            <View style={styles.px}>
              <SectionHeader title="Coming up" action="See all" onAction={() => router.push('/bookings')} />
              {data.upcomingReservations.slice(1, 4).map((r, i, arr) => (
                <ReservationTimelineItem key={r._id} reservation={r} showDay last={i === arr.length - 1} onPress={() => router.push(`/reservation/${r._id}`)} />
              ))}
            </View>
          )}

          <View style={[styles.px, { gap: spacing.md }]}>
            <SectionHeader title="News & events" action="See all" onAction={() => router.push('/news')} style={{ marginBottom: 0 }} />
            <Segmented value={feed} onChange={setFeed} options={[{ value: 'News', label: 'News' }, { value: 'Event', label: 'Events' }]} />
            {news.loading ? (
              <LoadingState />
            ) : news.data?.length ? (
              <View style={wide ? { flexDirection: 'row', gap: spacing.md } : { gap: spacing.md }}>
                {news.data.map((n) => (
                  <View key={n._id} style={wide ? { flex: 1 } : undefined}>
                    <NewsCard item={n} onPress={() => router.push(`/news/${n._id}`)} />
                  </View>
                ))}
              </View>
            ) : (
              <Card><EmptyState compact icon="newspaper-outline" title={feed === 'News' ? 'No announcements available' : 'No upcoming events'} /></Card>
            )}
          </View>

          <View>
            <SectionHeader title="Popular facilities" action="See all" onAction={() => router.push('/facilities')} style={styles.px} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
              {data.featuredFacilities.map((f) => (
                <FacilityMiniCard key={f._id} facility={f} onPress={() => router.push(`/facility/${f._id}`)} />
              ))}
            </ScrollView>
          </View>

          <View style={styles.px}>
            <Card padded={false} style={{ overflow: 'hidden' }}>
              <Image source={{ uri: BRAND.campusImage }} style={{ height: 120 }} contentFit="cover" transition={200} accessibilityLabel="Harbourside Campus" />
              <View style={styles.campusLogo}><Logo size={52} inverted /></View>
              <View style={{ padding: spacing.lg, paddingTop: spacing.xxl }}>
                <Text style={type.h3}>{BRAND.university}</Text>
                <Text style={type.small}>{BRAND.campus} · Questions? {BRAND.supportEmail}</Text>
              </View>
            </Card>
          </View>
        </>
      )}
    </Screen>
  );
}

/** Lead card: next booking, else what's due, else an invitation to book. */
function NextUp({ data, onOpen }: { data: StudentDashboard; onOpen: (href: Href) => void }) {
  const next = data.upcomingReservations[0];
  if (next) {
    return (
      <Pressable
        onPress={() => onOpen(`/reservation/${next._id}`)}
        accessibilityRole="button"
        accessibilityLabel={`Next booking: ${next.facility.name}, ${relativeDay(next.date)} ${formatTime(next.startTime)}`}
        style={({ pressed }) => [pressed && { opacity: 0.92 }]}
      >
        <LinearGradient colors={gradients.welcome} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.next}>
          <View style={styles.nextDate}><DateTile iso={next.date} /></View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <View style={styles.nextLabelRow}>
              <Text style={styles.nextLabel}>Next up</Text>
              <Badge label={next.status} />
            </View>
            <Text style={styles.nextWhen}>{relativeDay(next.date)} · {formatTime(next.startTime)}</Text>
            <Text style={styles.nextWhat} numberOfLines={1}>{next.facility.name}</Text>
            <Text style={styles.nextSub} numberOfLines={1}>Until {formatTime(next.endTime)} · {next.purpose}</Text>
          </View>
          <FacilityImage facility={next.facility} style={{ width: 76, height: 76 }} rounded={radius.md} />
        </LinearGradient>
      </Pressable>
    );
  }
  if (data.paymentsDue.count) {
    return (
      <Pressable onPress={() => onOpen('/payments')} accessibilityRole="button" style={({ pressed }) => [pressed && { opacity: 0.92 }]}>
        <LinearGradient colors={gradients.welcome} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.next}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text style={styles.nextLabel}>Payment due</Text>
            <Text style={styles.nextWhen}>{formatMoney(data.paymentsDue.total, data.paymentsDue.currency)}</Text>
            <Text style={styles.nextSub}>{data.paymentsDue.count} payment{data.paymentsDue.count === 1 ? '' : 's'} to settle (simulated)</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
        </LinearGradient>
      </Pressable>
    );
  }
  return (
    <LinearGradient colors={gradients.welcome} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.next, { flexDirection: 'column', alignItems: 'flex-start' }]}>
      <Text style={styles.nextLabel}>Nothing booked</Text>
      <Text style={styles.nextWhat}>Need a room, lab or court?</Text>
      <Button title="Book a facility" icon="calendar-outline" variant="accent" size="sm" full={false} onPress={() => onOpen('/facilities')} style={{ marginTop: spacing.md }} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  px: { paddingHorizontal: spacing.lg },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quick: { alignItems: 'center', gap: spacing.sm, width: '23%' },
  // Desktop: quick actions become a row of horizontal cards
  quickWide: { flex: 1, width: undefined, flexDirection: 'row', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, ...shadow.card },
  quickIcon: { width: 56, height: 56, borderRadius: radius.lg, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, borderRadius: radius.lg, padding: spacing.lg, overflow: 'hidden', ...shadow.card },
  nextDate: { alignSelf: 'flex-start' },
  nextLabelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  nextLabel: { color: 'rgba(255,255,255,0.86)', fontFamily: fonts.medium, fontSize: 13 },
  nextWhen: { color: '#fff', fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28 },
  nextWhat: { color: '#fff', fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  nextSub: { color: 'rgba(255,255,255,0.86)', fontFamily: fonts.regular, fontSize: 13 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  figure: { marginTop: spacing.sm, fontVariant: ['tabular-nums'] },
  campusLogo: { position: 'absolute', top: 120 - 28, left: spacing.lg },
});
