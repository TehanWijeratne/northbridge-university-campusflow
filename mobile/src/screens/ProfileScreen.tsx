import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, ListRow } from '@/components/ui/primitives';
import { API_URL, BRAND } from '@/config';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { formatDate } from '@/lib/format';
import { colors, fonts, gradients, radius, spacing, type } from '@/theme';

/** Profile & settings - shared by students and administrators. */
export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { confirm, toast } = useFeedback();
  if (!user) return null;
  const isAdmin = user.role === 'admin';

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
          <ListRow icon="server-outline" title="Connected server" subtitle={API_URL} last />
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
  avatar: { borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)' },
  name: { color: '#fff', fontFamily: fonts.semibold, fontSize: 20, marginTop: spacing.md },
  email: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 13 },
});
