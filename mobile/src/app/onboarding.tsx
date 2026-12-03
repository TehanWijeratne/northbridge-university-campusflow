import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthShell } from '@/components/AuthShell';
import type { IconName } from '@/components/ui/primitives';
import { Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useResponsive } from '@/lib/layout';
import { colors, fonts, radius, shadow, spacing, type } from '@/theme';

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&q=85&auto=format&fit=crop`;

const SLIDES: { title: string; text: string; image: string; badges: { icon: IconName; label: string }[] }[] = [
  {
    title: 'Book campus spaces in seconds',
    text: 'Study rooms, labs, courts and halls: see what’s free and reserve it without the queue.',
    image: photo('1564981797816-1043664bf78d'),
    badges: [{ icon: 'calendar', label: 'Tomorrow · 10:00' }, { icon: 'checkmark-circle', label: 'Approved' }],
  },
  {
    title: 'Report an issue, follow every fix',
    text: 'Snap a photo of a broken light or slow Wi-Fi and track it from submitted to resolved.',
    image: photo('1531482615713-2afd69097998'),
    badges: [{ icon: 'construct', label: 'MNT-2041' }, { icon: 'time', label: 'In progress' }],
  },
  {
    title: 'Fees and visitors, all in one place',
    text: 'Check what you owe, settle it, and register guests with a pass they show at the gate.',
    image: photo('1592280771190-3e2e4d571952'),
    badges: [{ icon: 'wallet', label: 'All settled' }, { icon: 'id-card', label: 'Visitor pass' }],
  },
];

/** First-launch intro carousel (Next / Skip, progress bars at the top). */
export default function Onboarding() {
  const router = useRouter();
  const { completeOnboarding } = useAuth();
  const { wide } = useResponsive();
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  // Navigate first, then flip the flag: flipping it first removes this screen from the
  // navigator mid-transition and the router fell through to the wrong auth screen.
  const finish = (to: '/welcome' | '/register') => {
    router.replace(to);
    void completeOnboarding();
  };

  const body = (
    <>
      <View style={styles.progress} accessibilityLabel={`Step ${i + 1} of ${SLIDES.length}`}>
        {SLIDES.map((s, n) => <View key={s.title} style={[styles.bar, n <= i && styles.barOn]} />)}
      </View>

      <View style={styles.center}>
        <Illustration image={slide.image} badges={slide.badges} />
        <View style={{ gap: spacing.sm, alignItems: 'center' }}>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.text}>{slide.text}</Text>
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        {last ? (
          <>
            <Button title="Get started" onPress={() => finish('/register')} />
            <Button title="I already have an account" variant="ghost" onPress={() => finish('/welcome')} />
          </>
        ) : (
          <>
            <Button title="Next" icon="arrow-forward" onPress={() => setI(i + 1)} />
            <Pressable onPress={() => finish('/welcome')} style={styles.skip} accessibilityRole="button">
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          </>
        )}
      </View>
    </>
  );

  if (wide) return <AuthShell back={false}>{body}</AuthShell>;
  return <SafeAreaView style={styles.root}>{body}</SafeAreaView>;
}

/** Photo in a soft blob with floating status chips - an "illustration" built from real UI pieces. */
function Illustration({ image, badges }: { image: string; badges: { icon: IconName; label: string }[] }) {
  return (
    <View style={styles.illo}>
      <View style={styles.blob} />
      <Image source={{ uri: image }} style={styles.photo} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />
      <View style={[styles.chip, { top: 18, left: -6 }]}>
        <View style={[styles.chipIcon, { backgroundColor: colors.primarySoft }]}><Ionicons name={badges[0].icon} size={14} color={colors.primary} /></View>
        <Text style={styles.chipText}>{badges[0].label}</Text>
      </View>
      <View style={[styles.chip, { bottom: 22, right: -10, backgroundColor: colors.accent }]}>
        <Ionicons name={badges[1].icon} size={14} color={colors.onAccent} />
        <Text style={[styles.chipText, { color: colors.onAccent }]}>{badges[1].label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, padding: spacing.xxl, paddingTop: spacing.md, justifyContent: 'space-between' },
  progress: { flexDirection: 'row', gap: 8 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.divider },
  barOn: { backgroundColor: colors.primary },
  center: { alignItems: 'center', gap: spacing.xxl, paddingVertical: spacing.xl },
  title: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 32, color: colors.text, textAlign: 'center' },
  text: { ...type.body, color: colors.textSecondary, textAlign: 'center', maxWidth: 340 },
  skip: { alignSelf: 'center', padding: spacing.sm },
  skipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  illo: { width: 260, height: 250, alignItems: 'center', justifyContent: 'center' },
  blob: { position: 'absolute', width: 250, height: 250, borderRadius: 125, backgroundColor: colors.primarySoft },
  photo: { width: 200, height: 200, borderRadius: 100, borderWidth: 6, borderColor: colors.surface },
  chip: {
    position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface,
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, ...shadow.raised,
  },
  chipIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
});
