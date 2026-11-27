import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { dashboardApi } from '@/api/services';
import { StyleSheet, Text, View } from 'react-native';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, ListRow } from '@/components/ui/primitives';
import { API_MODE, API_URL, BRAND } from '@/config';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDate, formatMoney } from '@/lib/format';
import { colors, fonts, gradients, radius, spacing, type } from '@/theme';

/** Profile & settings - shared by students and administrators. */
export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { confirm, toast } = useFeedback();
  const isAdmin = user?.role === 'admin';
  // Stats strip under the hero (reference: credits / GPA / year row)
  const stats = useApi(async () => {
    if (isAdmin) {
      const d = await dashboardApi.admin();
      return [
        { value: String(d.counts.pendingReservations), label: 'Pending bookings' },
        { value: String(d.counts.openComplaints), label: 'Open requests' },
        { value: String(d.counts.visitorsToday), label: 'Visitors today' },
      ];
    }
    const d = await dashboardApi.student();
    return [
      { value: String(d.counts.totalBookings), label: 'Total bookings' },
      { value: String(d.counts.openRequests), label: 'Open requests' },
      { value: formatMoney(d.paymentsDue.total, d.paymentsDue.currency), label: 'Payments due' },
    ];
  }, [isAdmin]);
  if (!user) return null;

  const logout = async () => {
    const { ok } = await confirm({ title: 'Sign out?', message: 'You will need to sign in again to use CampusFlow.', confirmText: 'Sign out' });
    if (!ok) return;
    await signOut();
    toast('Signed out', 'info');
  };

  return (
    <Screen contentStyle={{ paddingTop: spacing.sm, paddingBottom: TAB_BAR_SPACE }}>
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Avatar name={user.name} uri={user.avatar?.url} size={76} style={styles.avatar} />
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <Badge label={isAdmin ? 'Administrator' : `Student · ${user.studentId ?? ''}`} tone="accent" icon={isAdmin ? 'shield-checkmark' : 'school'} style={{ alignSelf: 'center', marginTop: spacing.sm }} />
      </LinearGradient>

      <View style={styles.stats}>
        {(stats.data ?? [{ value: '–', label: 'Loading' }, { value: '–', label: '' }, { value: '–', label: '' }]).map((st, n) => (
          <View key={n} style={[styles.stat, n > 0 && styles.statDivider]}>
            <Text style={styles.statValue}>{st.value}</Text>
            <Text style={type.caption}>{st.label}</Text>
          </View>
        ))}
      </View>

      <View>
        <Text style={[type.h3, { marginBottom: spacing.sm }]}>Account</Text>
        <Card padded={false}>
          <ListRow icon="person-outline" title="Edit profile" subtitle="Name, phone, faculty and photo" onPress={() => router.push('/edit-profile')} />
          <ListRow icon="lock-closed-outline" title="Change password" subtitle="Keep your account secure" onPress={() => router.push('/change-password')} last />
        </Card>
      </View>

      <View>
        <Text style={[type.h3, { marginBottom: spacing.sm }]}>Details</Text>
        <Card padded={false}>
          {!isAdmin && <ListRow icon="school-outline" title="Faculty" subtitle={user.faculty || 'Not set'} />}
          <ListRow icon="call-outline" title="Phone" subtitle={user.phone || 'Not set'} />
          <ListRow icon="calendar-outline" title="Member since" subtitle={formatDate(user.createdAt, { year: true })} last />
        </Card>
      </View>

      <View>
        <Text style={[type.h3, { marginBottom: spacing.sm }]}>Support</Text>
        <Card padded={false}>
          <ListRow icon="help-buoy-outline" title="Help & support" subtitle={BRAND.supportEmail} />
          <ListRow icon="server-outline" title={`Connected server (${API_MODE})`} subtitle={API_URL || 'Not configured'} last />
        </Card>
      </View>

      <Card padded={false}>
        <ListRow icon="log-out-outline" iconColor={colors.danger} iconBg={colors.dangerSoft} title="Sign out" onPress={logout} last />
      </Card>

      <Text style={[type.caption, { textAlign: 'center' }]}>CampusFlow v1.0 · {BRAND.university}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center' },
  stats: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.md, marginTop: -spacing.xs, borderWidth: 1, borderColor: colors.divider },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: colors.divider },
  statValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.primary },
  avatar: { borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)' },
  name: { color: '#fff', fontFamily: fonts.semibold, fontSize: 20, marginTop: spacing.md },
  email: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 13 },
});
