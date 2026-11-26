import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { dashboardApi, newsApi } from '@/api/services';
import { FACILITY_CATEGORIES } from '@/api/types';
import { Logo } from '@/components/Brand';
import { useResponsive } from '@/lib/layout';
import { NewsCard } from '@/components/news';
import { useState } from 'react';
import { FacilityMiniCard, ReservationTimelineItem, categoryIcon } from '@/components/cards';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Card, EmptyState, ErrorState, IconButton, LoadingState, SectionHeader, Segmented, type IconName } from '@/components/ui/primitives';
import { BRAND } from '@/config';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { formatMoney, greeting } from '@/lib/format';
import { colors, fonts, gradients, radius, shadow, spacing, type } from '@/theme';

/** Representative photo per facility category (same Unsplash photos as the sample facilities). */
const STORY_PHOTOS: Record<string, string> = {
  Library: '1521587760476-6c12a4b040da', Laboratory: '1531482615713-2afd69097998', 'Lecture Hall': '1524178232363-1fb2b075b655',
  Sports: '1546519638-68e109498ffc', Auditorium: '1505373877841-8d25f7d46678', Cafeteria: '1554118811-1e0d58224f24',
  'Meeting Room': '1497366216548-37526070297c', 'Study Space': '1507842217343-583bb7270b66',
};
const storyImage = (c: string) => `https://images.unsplash.com/photo-${STORY_PHOTOS[c] ?? STORY_PHOTOS.Library}?w=400&q=85&auto=format&fit=crop`;

const QUICK_ACTIONS: { icon: IconName; label: string; href: Href; tint: string; bg: string }[] = [
  { icon: 'calendar-outline', label: 'Book', href: '/facilities', tint: colors.primary, bg: colors.primarySoft },
  { icon: 'construct-outline', label: 'Report', href: '/new-request', tint: colors.info, bg: colors.infoSoft },
  { icon: 'id-card-outline', label: 'Visitor', href: '/new-visitor', tint: colors.success, bg: colors.successSoft },
  { icon: 'wallet-outline', label: 'Pay', href: '/payments', tint: colors.accentInk, bg: colors.accentSoft },
];

export default function StudentHome() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => dashboardApi.student());
  const { wide } = useResponsive();
  const [feed, setFeed] = useState<'News' | 'Event'>('News');
  const news = useApi(() => newsApi.list({ type: feed, scope: feed === 'Event' ? 'upcoming' : undefined, limit: 3 }), [feed]);
  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingHorizontal: 0, paddingBottom: TAB_BAR_SPACE, gap: spacing.xl }}>
      {/* Top bar */}
      <View style={styles.topBar}>
        {!wide && <Logo size={40} />}
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>{greeting()}</Text>
          <Text style={type.h3}>{BRAND.university}</Text>
        </View>
        <IconButton icon="search" label="Search facilities" onPress={() => router.push('/facilities')} />
        <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profile">
          <Avatar name={user?.name ?? '?'} uri={user?.avatar?.url} size={40} />
        </Pressable>
      </View>

      {/* Welcome banner (reference: "Welcome back! Peter 👋") */}
      <View style={styles.px}>
        <LinearGradient colors={gradients.welcome} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.welcome}>
          <View style={styles.welcomeCircle} />
          <Text style={styles.welcomeTitle}>Welcome back, {firstName} 👋</Text>
          <Text style={styles.welcomeSub}>
            {data
              ? `${data.upcomingReservations.length} upcoming booking${data.upcomingReservations.length === 1 ? '' : 's'} · ${data.counts.openRequests} open request${data.counts.openRequests === 1 ? '' : 's'}`
              : 'Here’s what’s happening on campus'}
          </Text>
        </LinearGradient>
      </View>

      {/* Category "stories" (reference: story row at the top of Home) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
        {FACILITY_CATEGORIES.map((c) => (
          <Pressable key={c} onPress={() => router.push({ pathname: '/facilities', params: { category: c } })} accessibilityRole="button" accessibilityLabel={`${c} facilities`} style={({ pressed }) => [styles.story, pressed && { opacity: 0.85 }]}>
            <Image source={{ uri: storyImage(c) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            <LinearGradient colors={['transparent', 'rgba(15,23,42,0.78)']} style={StyleSheet.absoluteFill} />
            <View style={styles.storyIcon}><Ionicons name={categoryIcon[c]} size={13} color={colors.primary} /></View>
            <Text style={styles.storyText} numberOfLines={2}>{c}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Quick actions */}
      <View style={[styles.px, styles.quickRow, wide && { gap: spacing.md }]}>
        {QUICK_ACTIONS.map((a) => (
          <Pressable key={a.label} onPress={() => router.push(a.href)} style={({ pressed }) => [styles.quick, wide && styles.quickWide, pressed && { opacity: 0.8 }]} accessibilityRole="button">
            <View style={[styles.quickIcon, { backgroundColor: a.bg }]}>
              <Ionicons name={a.icon} size={22} color={a.tint} />
            </View>
            <Text style={type.smallMedium}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState message={error?.message ?? 'Unknown error'} onRetry={reload} />
      ) : (
        <>
          {/* Summary cards */}
          <View style={[styles.px, { flexDirection: 'row', gap: spacing.md }]}>
            <Card style={{ flex: 1 }} onPress={() => router.push('/payments')}>
              <View style={styles.summaryHead}>
                <Ionicons name="wallet" size={16} color={data.paymentsDue.count ? colors.warning : colors.success} />
                <Text style={type.caption}>Payments due</Text>
              </View>
              <Text style={[type.h2, { marginTop: 6 }]}>{formatMoney(data.paymentsDue.total, data.paymentsDue.currency)}</Text>
              <Text style={type.small}>{data.paymentsDue.count ? `${data.paymentsDue.count} outstanding` : 'All settled 🎉'}</Text>
            </Card>
            <Card style={{ flex: 1 }} onPress={() => router.push('/requests')}>
              <View style={styles.summaryHead}>
                <Ionicons name="construct" size={16} color={colors.info} />
                <Text style={type.caption}>Open requests</Text>
              </View>
              <Text style={[type.h2, { marginTop: 6 }]}>{data.counts.openRequests}</Text>
              <Text style={type.small}>{data.counts.upcomingVisitors} visitor{data.counts.upcomingVisitors === 1 ? '' : 's'} expected</Text>
            </Card>
          </View>

          {/* Upcoming bookings as a timeline */}
          <View style={styles.px}>
            <SectionHeader title="Upcoming bookings" action="See all" onAction={() => router.push('/bookings')} />
            {data.upcomingReservations.length === 0 ? (
              <Card>
                <EmptyState compact icon="calendar-clear-outline" title="Nothing booked yet" message="Reserve a study room, lab or court in a few taps." action="Browse facilities" onAction={() => router.push('/facilities')} />
              </Card>
            ) : (
              data.upcomingReservations.slice(0, 3).map((r, i, arr) => (
                <ReservationTimelineItem key={r._id} reservation={r} showDay last={i === arr.length - 1} onPress={() => router.push(`/reservation/${r._id}`)} />
              ))
            )}
          </View>

          {/* News & Events (reference: News / Events tabs on the main screen) */}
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
              <Card><EmptyState compact icon="newspaper-outline" title={feed === 'News' ? 'No news yet' : 'No upcoming events'} message="Check back soon." /></Card>
            )}
          </View>

          {/* Popular facilities carousel (reference: "Events" cards) */}
          <View>
            <SectionHeader title="Popular facilities" action="View all" onAction={() => router.push('/facilities')} style={styles.px} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
              {data.featuredFacilities.map((f) => (
                <FacilityMiniCard key={f._id} facility={f} onPress={() => router.push(`/facility/${f._id}`)} />
              ))}
            </ScrollView>
          </View>

          {/* Campus card (reference: university hero) */}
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

const styles = StyleSheet.create({
  px: { paddingHorizontal: spacing.lg },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  welcome: { borderRadius: radius.lg, padding: spacing.xl, overflow: 'hidden', ...shadow.card },
  welcomeCircle: { position: 'absolute', right: -30, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.08)' },
  welcomeTitle: { color: '#fff', fontFamily: fonts.semibold, fontSize: 20 },
  welcomeSub: { color: 'rgba(255,255,255,0.82)', fontFamily: fonts.regular, fontSize: 13, marginTop: 4 },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quick: { alignItems: 'center', gap: 6, width: '23%' },
  // Desktop: quick actions become a row of horizontal cards
  quickWide: { flex: 1, width: undefined, flexDirection: 'row', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, ...shadow.card },
  quickIcon: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  story: { width: 96, height: 124, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 2, borderColor: colors.primary, justifyContent: 'flex-end', padding: spacing.sm, backgroundColor: colors.primarySoft },
  storyIcon: { position: 'absolute', top: 8, left: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  storyText: { color: '#fff', fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  campusLogo: { position: 'absolute', top: 92, left: spacing.lg },
});
