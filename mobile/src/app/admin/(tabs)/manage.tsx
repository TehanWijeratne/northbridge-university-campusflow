import { useRouter, type Href } from 'expo-router';
import { Text, View } from 'react-native';
import { dashboardApi } from '@/api/services';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { PageTitle, Screen } from '@/components/ui/Screen';
import { Badge, Card, ListRow, type IconName } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { colors, spacing, type } from '@/theme';

/** Admin hub for the remaining modules. */
export default function Manage() {
  const router = useRouter();
  const { data, refreshing, refresh } = useApi(() => dashboardApi.admin());
  const c = data?.counts;

  const sections: { title: string; items: { icon: IconName; title: string; subtitle: string; href: Href; tint: string; bg: string; badge?: number }[] }[] = [
    {
      title: 'People',
      items: [
        { icon: 'people-outline', title: 'Staff', subtitle: c ? `${c.staff} active staff members` : 'Staff profiles & departments', href: '/admin/staff', tint: colors.primary, bg: colors.primarySoft },
        { icon: 'school-outline', title: 'Students', subtitle: c ? `${c.students} registered students` : 'Student accounts', href: '/admin/students', tint: colors.primary, bg: colors.primarySoft },
      ],
    },
    {
      title: 'Operations',
      items: [
        { icon: 'construct-outline', title: 'Maintenance & complaints', subtitle: 'Review, assign and respond', href: '/admin/requests', tint: colors.info, bg: colors.infoSoft, badge: c?.openComplaints },
        { icon: 'id-card-outline', title: 'Visitor desk', subtitle: 'Approvals, check-in & check-out', href: '/admin/visitors', tint: colors.success, bg: colors.successSoft, badge: c?.pendingVisitors },
        { icon: 'wallet-outline', title: 'Payments', subtitle: 'Fees, fines & booking charges', href: '/admin/payments', tint: colors.accentInk, bg: colors.accentSoft },
        { icon: 'newspaper-outline', title: 'News & events', subtitle: 'Publish campus news and events', href: '/admin/news', tint: colors.primary, bg: colors.primarySoft },
      ],
    },
    {
      title: 'Create',
      items: [
        { icon: 'megaphone-outline', title: 'New post or event', subtitle: 'Share news with students', href: '/admin/news-form', tint: colors.primary, bg: colors.primarySoft },
        { icon: 'add-circle-outline', title: 'New facility', subtitle: 'Add a bookable space', href: '/admin/facility-form', tint: colors.primary, bg: colors.primarySoft },
        { icon: 'person-add-outline', title: 'New staff member', subtitle: 'Add to the directory', href: '/admin/staff-form', tint: colors.primary, bg: colors.primarySoft },
        { icon: 'receipt-outline', title: 'New payment record', subtitle: 'Bill a student', href: '/admin/payment-form', tint: colors.accentInk, bg: colors.accentSoft },
        { icon: 'person-add-outline', title: 'Register a visitor', subtitle: 'Pre-approved visit', href: '/admin/visitor-form', tint: colors.success, bg: colors.successSoft },
      ],
    },
  ];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: TAB_BAR_SPACE }}>
      <PageTitle title="Manage" subtitle="Northbridge University campus administration" />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
        {sections.map((s) => (
          <View key={s.title}>
            <Text style={[type.h3, { marginBottom: spacing.sm }]}>{s.title}</Text>
            <Card padded={false}>
              {s.items.map((it, i) => (
                <ListRow
                  key={it.title}
                  icon={it.icon}
                  iconColor={it.tint}
                  iconBg={it.bg}
                  title={it.title}
                  subtitle={it.subtitle}
                  onPress={() => router.push(it.href)}
                  right={it.badge ? <Badge label={`${it.badge} open`} tone="warning" /> : undefined}
                  last={i === s.items.length - 1}
                />
              ))}
            </Card>
          </View>
        ))}
      </View>
    </Screen>
  );
}
