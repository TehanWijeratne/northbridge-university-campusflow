import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { dashboardApi } from '@/api/services';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { PageTitle, Screen } from '@/components/ui/Screen';
import { Card, ListRow, type IconName } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { formatMoney } from '@/lib/format';
import { colors, fonts, gradients, radius, spacing, type } from '@/theme';

/** Hub for the student-facing services: payments, maintenance/complaints, visitors, staff directory. */
export default function Services() {
  const router = useRouter();
  const { data, refreshing, refresh } = useApi(() => dashboardApi.student());

  const groups: { title: string; items: { icon: IconName; title: string; subtitle: string; href: Href; tint: string; bg: string }[] }[] = [
    {
      title: 'Maintenance & complaints',
      items: [
        { icon: 'add-circle-outline', title: 'Report an issue', subtitle: 'Broken equipment, leaks, Wi-Fi, noise…', href: '/new-request', tint: colors.info, bg: colors.infoSoft },
        { icon: 'construct-outline', title: 'My requests', subtitle: data ? `${data.counts.openRequests} open` : 'Track progress', href: '/requests', tint: colors.info, bg: colors.infoSoft },
      ],
    },
    {
      title: 'Visitors',
      items: [
        { icon: 'person-add-outline', title: 'Register a visitor', subtitle: 'Get a campus pass for a guest', href: '/new-visitor', tint: colors.success, bg: colors.successSoft },
        { icon: 'id-card-outline', title: 'My visitors', subtitle: data ? `${data.counts.upcomingVisitors} upcoming` : 'Visit history', href: '/visitors', tint: colors.success, bg: colors.successSoft },
      ],
    },
    {
      title: 'Campus',
      items: [
        { icon: 'newspaper-outline', title: 'News & events', subtitle: 'Campus news, talks and activities', href: '/news', tint: colors.primary, bg: colors.primarySoft },
        { icon: 'wallet-outline', title: 'Payments', subtitle: 'Fees, fines and booking charges', href: '/payments', tint: colors.accentInk, bg: colors.accentSoft },
        { icon: 'people-outline', title: 'Staff directory', subtitle: 'Find staff and departments', href: '/directory', tint: colors.primary, bg: colors.primarySoft },
      ],
    },
  ];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: TAB_BAR_SPACE }}>
      <PageTitle title="Campus services" subtitle="Everything Northbridge, in one place" />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>Outstanding balance</Text>
            <Text style={styles.heroValue}>{data ? formatMoney(data.paymentsDue.total) : '—'}</Text>
            <Text style={styles.heroSub}>{data?.paymentsDue.count ? `${data.paymentsDue.count} payment${data.paymentsDue.count === 1 ? '' : 's'} due` : 'You’re all paid up'}</Text>
          </View>
          <Text onPress={() => router.push('/payments')} style={styles.heroLink} accessibilityRole="link">View →</Text>
        </LinearGradient>

        {groups.map((g) => (
          <View key={g.title}>
            <Text style={[type.h3, { marginBottom: spacing.sm }]}>{g.title}</Text>
            <Card padded={false}>
              {g.items.map((it, i) => (
                <ListRow key={it.title} icon={it.icon} iconColor={it.tint} iconBg={it.bg} title={it.title} subtitle={it.subtitle} onPress={() => router.push(it.href)} last={i === g.items.length - 1} />
              ))}
            </Card>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: spacing.xl, flexDirection: 'row', alignItems: 'center' },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.medium, fontSize: 12 },
  heroValue: { color: '#fff', fontFamily: fonts.semibold, fontSize: 28, marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 12 },
  heroLink: { color: colors.accent, fontFamily: fonts.semibold, fontSize: 14 },
});
