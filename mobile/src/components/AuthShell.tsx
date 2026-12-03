import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRAND } from '@/config';
import { useResponsive } from '@/lib/layout';
import { colors, fonts, radius, shadow, spacing, type, university } from '@/theme';
import { CrestTile, Wordmark } from './Brand';
import { Screen } from './ui/Screen';

/**
 * Layout for the signed-out screens.
 *  - Phones: a single column on a soft navy-to-parchment wash, round back button top-left.
 *  - Tablet / desktop: split view - the form on the left, a navy showcase panel on the right.
 */
export function AuthShell({ children, back = true }: { children: ReactNode; back?: boolean }) {
  const { wide, desktop } = useResponsive();

  if (!wide) {
    return (
      <View style={styles.phoneRoot}>
        <LinearGradient colors={university.wash} locations={[0, 0.24, 0.48]} style={StyleSheet.absoluteFill} />
        <Screen bg="transparent" header={back ? <BackButton /> : undefined} contentStyle={[styles.phoneContent, !back && { paddingTop: spacing.xxxl }]}>
          {children}
        </Screen>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.frame}>
        <View style={styles.left}>
          <View style={styles.leftTop}>
            <CrestTile size={42} />
            <Wordmark />
          </View>
          <ScrollView contentContainerStyle={styles.leftScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.formCol}>{children}</View>
          </ScrollView>
          <Text style={styles.legal}>© {new Date().getFullYear()} {BRAND.university} · Help: {BRAND.supportEmail}</Text>
        </View>
        <ShowcasePanel compact={!desktop} />
      </View>
    </SafeAreaView>
  );
}

const HIGHLIGHTS = [
  { icon: 'business', label: 'Facilities' },
  { icon: 'construct', label: 'Maintenance' },
  { icon: 'wallet', label: 'Payments' },
  { icon: 'id-card', label: 'Visitors' },
] as const;

function BackButton() {
  const router = useRouter();
  return (
    <View style={styles.backRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={8}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name="chevron-back" size={20} color={university.navy} />
      </Pressable>
    </View>
  );
}

/** Right-hand marketing panel: campus photo under a navy wash, headline and an illustrative app preview. */
function ShowcasePanel({ compact = false }: { compact?: boolean }) {
  return (
    <View style={[styles.right, compact && { flex: 0.9 }]}>
      <Image source={{ uri: BRAND.campusImage }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} accessibilityLabel="Northbridge University campus" />
      <LinearGradient colors={['rgba(15,34,61,0.97)', 'rgba(15,34,61,0.88)', 'rgba(9,22,41,0.72)']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />

      <View style={styles.rightInner}>
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.headline}>Every campus service.{'\n'}One tap away.</Text>
          <Text style={styles.sub}>Book spaces, report issues, pay fees and welcome visitors at {BRAND.university}.</Text>
        </View>

        {!compact && <PreviewCard />}

        <View style={styles.strip}>
          {HIGHLIGHTS.map((h) => (
            <View key={h.label} style={styles.stripItem}>
              <View style={styles.stripIcon}><Ionicons name={h.icon} size={16} color={university.navy} /></View>
              <Text style={styles.stripText}>{h.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Static illustration of the app's booking card (not live data). */
function PreviewCard() {
  return (
    <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.previewBar}>
        <Text style={styles.previewBarText}>CampusFlow</Text>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {['#F87171', '#FBBF24', '#34D399'].map((c) => <View key={c} style={[styles.winDot, { backgroundColor: c }]} />)}
        </View>
      </View>
      <View style={styles.previewBody}>
        <View style={styles.previewHero}>
          <Text style={styles.previewHello}>Welcome back</Text>
          <Text style={styles.previewHelloSub}>2 upcoming bookings · 1 open request</Text>
        </View>
        <View style={styles.previewRow}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=300&q=80&auto=format&fit=crop' }} style={styles.previewImg} contentFit="cover" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.bodyMedium} numberOfLines={1}>Main Library · Study Room 3</Text>
            <Text style={type.small}>Tomorrow · 10:00 AM – 12:00 PM</Text>
          </View>
          <View style={styles.previewBadge}><Text style={styles.previewBadgeText}>Approved</Text></View>
        </View>
        <View style={styles.previewStats}>
          <View style={styles.previewStat}><Text style={styles.previewStatNum}>2</Text><Text style={type.caption}>Bookings</Text></View>
          <View style={styles.previewStat}><Text style={styles.previewStatNum}>1</Text><Text style={type.caption}>Request</Text></View>
          <View style={[styles.previewStat, { backgroundColor: colors.accent }]}><Text style={[styles.previewStatNum, { color: colors.onAccent }]}>$15</Text><Text style={[type.caption, { color: colors.onAccent }]}>Due</Text></View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  phoneRoot: { flex: 1, backgroundColor: colors.surface },
  backRow: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, height: 56, justifyContent: 'center' },
  backBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: university.fieldBorder,
  },
  phoneContent: { paddingTop: 0, paddingHorizontal: spacing.xxl, gap: spacing.xl, flexGrow: 1 },
  page: { flex: 1, backgroundColor: colors.background },
  frame: { flex: 1, flexDirection: 'row', margin: spacing.lg, backgroundColor: colors.surface, borderRadius: 28, overflow: 'hidden', ...shadow.card },
  left: { flex: 1, paddingHorizontal: spacing.xxxl, paddingVertical: spacing.xxl },
  leftTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  leftScroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.xxl },
  formCol: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: spacing.xl },
  legal: { ...type.caption, textAlign: 'center' },
  right: { flex: 1.05, margin: spacing.md, borderRadius: 22, overflow: 'hidden', backgroundColor: university.navy },
  rightInner: { flex: 1, padding: 44, justifyContent: 'space-between', gap: spacing.xxl },
  headline: { fontFamily: fonts.semibold, fontSize: 38, lineHeight: 46, color: '#fff', letterSpacing: -0.5 },
  sub: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 26, color: 'rgba(255,255,255,0.88)', maxWidth: 460 },
  preview: { borderRadius: 18, overflow: 'hidden', backgroundColor: colors.surface, ...shadow.raised, maxWidth: 520 },
  previewBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.text, paddingHorizontal: spacing.lg, paddingVertical: 10 },
  previewBarText: { color: '#fff', fontFamily: fonts.semibold, fontSize: 13 },
  winDot: { width: 9, height: 9, borderRadius: 5 },
  previewBody: { padding: spacing.lg, gap: spacing.md },
  previewHero: { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.lg },
  previewHello: { color: '#fff', fontFamily: fonts.semibold, fontSize: 16 },
  previewHelloSub: { color: 'rgba(255,255,255,0.85)', fontFamily: fonts.regular, fontSize: 12 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.divider },
  previewImg: { width: 48, height: 48, borderRadius: 10 },
  previewBadge: { backgroundColor: colors.successSoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  previewBadgeText: { color: colors.success, fontFamily: fonts.medium, fontSize: 11 },
  previewStats: { flexDirection: 'row', gap: spacing.sm },
  previewStat: { flex: 1, backgroundColor: colors.primarySoft, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  previewStatNum: { fontFamily: fonts.semibold, fontSize: 18, color: colors.primary },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.lg, padding: spacing.md, justifyContent: 'space-around' },
  stripItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  stripIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#E6EBF3', alignItems: 'center', justifyContent: 'center' },
  stripText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
});
