import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthShell } from '@/components/AuthShell';
import { Logo, Wordmark } from '@/components/Brand';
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

  return (
    <View style={{ flex: 1, backgroundColor: '#0F235F' }}>
      <StatusBar style="light" />
      <Image source={{ uri: BRAND.campusImage }} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} accessibilityLabel="Northbridge University campus" />
      <LinearGradient colors={['rgba(15,35,95,0.30)', 'rgba(15,35,95,0.82)', '#0F235F']} locations={[0, 0.45, 0.75]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          <Logo size={54} inverted />
          <View>
            <Text style={styles.uni}>{BRAND.university.toUpperCase()}</Text>
            <Text style={styles.campus}>{BRAND.campus}</Text>
          </View>
        </View>

        <View style={{ gap: spacing.xl }}>
          <Wordmark light />
          <Text style={styles.headline}>Every campus service,{'\n'}one tap away.</Text>
          <View style={{ gap: spacing.md }}>
            {FEATURES.map((f) => (
              <View key={f.text} style={styles.feature}>
                <View style={styles.featureIcon}><Ionicons name={f.icon} size={17} color="#fff" /></View>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>
          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <Button title="Sign in" onPress={() => router.push('/login')} variant="accent" icon="log-in-outline" />
            <Button title="Create a student account" onPress={() => router.push('/register')} variant="outline" tint="#FFFFFF" style={styles.ghostBtn} />
          </View>
          <Text style={styles.footnote}>Staff & administrators sign in with their university account.</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.2, color: colors.primary },
  safe: { flex: 1, justifyContent: 'space-between', padding: spacing.xxl },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  uni: { color: '#fff', fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1.2 },
  campus: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular, fontSize: 12 },
  headline: { ...type.display, color: '#fff', fontSize: 30, lineHeight: 38 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  featureText: { color: 'rgba(255,255,255,0.92)', fontFamily: fonts.regular, fontSize: 14 },
  ghostBtn: { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.4)' },
  footnote: { color: 'rgba(255,255,255,0.6)', fontFamily: fonts.regular, fontSize: 12, textAlign: 'center' },
});
