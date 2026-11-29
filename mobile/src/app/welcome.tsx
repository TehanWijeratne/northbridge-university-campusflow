import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthShell } from '@/components/AuthShell';
import { Logo } from '@/components/Brand';
import { Button } from '@/components/ui/primitives';
import { BRAND } from '@/config';
import { useResponsive } from '@/lib/layout';
import { colors, fonts, spacing, type } from '@/theme';

const FEATURES = [
  { icon: 'business-outline', text: 'Book libraries, labs, courts and halls' },
  { icon: 'construct-outline', text: 'Report maintenance issues with photos' },
  { icon: 'wallet-outline', text: 'Track fees and payments in one place' },
  { icon: 'id-card-outline', text: 'Register visitors to campus' },
] as const;

/** Branded splash / onboarding screen shown to signed-out users. */
export default function Welcome() {
  const router = useRouter();
  const { wide } = useResponsive();

  // Tablet / desktop: same split layout as sign-in, with the intro on the left.
  if (wide) {
    return (
      <AuthShell back={false}>
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.eyebrow}>{BRAND.university.toUpperCase()} · {BRAND.campus.toUpperCase()}</Text>
          <Text style={[type.display, { fontSize: 34, lineHeight: 42 }]}>Welcome to CampusFlow</Text>
          <Text style={[type.body, { color: colors.textSecondary }]}>CampusFlow brings bookings, maintenance, payments and visitors together in one place.</Text>
        </View>
        <View style={{ gap: spacing.md }}>
          {FEATURES.map((f) => (
            <View key={f.text} style={styles.feature}>
              <View style={[styles.featureIcon, { backgroundColor: colors.primarySoft }]}><Ionicons name={f.icon} size={17} color={colors.primary} /></View>
              <Text style={[styles.featureText, { color: colors.text }]}>{f.text}</Text>
            </View>
          ))}
        </View>
        <View style={{ gap: spacing.sm }}>
          <Button title="Sign in" onPress={() => router.push('/login')} icon="log-in-outline" />
          <Button title="Create a student account" onPress={() => router.push('/register')} variant="outline" />
        </View>
        <Text style={[type.small, { textAlign: 'center' }]}>Staff & administrators sign in with their university account.</Text>
      </AuthShell>
    );
  }

  // Phone: one photo, one message, one button. Sign-up is linked from the sign-in screen.
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image source={{ uri: BRAND.campusImage }} style={styles.photo} contentFit="cover" transition={400} accessibilityLabel="Northbridge University campus" />
      <LinearGradient
        colors={['rgba(15,34,61,0.92)', 'rgba(15,34,61,0.55)', 'rgba(15,34,61,0.6)', colors.primary]}
        locations={[0, 0.35, 0.7, 1]}
        style={styles.photo}
      />
      <SafeAreaView style={styles.safe}>
        <View style={styles.brand}>
          <Logo size={52} />
          <Text style={styles.brandName}>
            Campus<Text style={{ color: colors.accent }}>Flow</Text>
          </Text>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.headline}>Your campus,{'\n'}in one place</Text>
          <Text style={styles.sub}>Book spaces, report issues, pay fees and welcome visitors at {BRAND.university}.</Text>
          <Button title="Get started" onPress={() => router.push('/login')} variant="accent" icon="school-outline" style={styles.cta} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.2, color: colors.primary },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  featureText: { fontFamily: fonts.regular, fontSize: 14 },
  root: { flex: 1, backgroundColor: colors.primary },
  photo: { position: 'absolute', top: 0, left: 0, right: 0, height: '78%' },
  safe: { flex: 1, justifyContent: 'space-between', paddingHorizontal: spacing.xxl, paddingBottom: spacing.xxl },
  brand: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xl },
  brandName: { fontFamily: fonts.semibold, fontSize: 20, color: '#fff', letterSpacing: -0.2 },
  bottom: { alignItems: 'center', gap: spacing.md },
  headline: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, color: '#fff', textAlign: 'center', letterSpacing: -0.4 },
  sub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: 'rgba(255,255,255,0.75)', textAlign: 'center', maxWidth: 300 },
  cta: { alignSelf: 'stretch', marginTop: spacing.lg },
});
