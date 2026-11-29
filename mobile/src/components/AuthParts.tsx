import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BRAND } from '@/config';
import { useResponsive } from '@/lib/layout';
import { colors, fonts, spacing, type, university } from '@/theme';
import { CrestTile } from './Brand';

/** Crest tile + university name + title + subtitle, shared by sign-in and sign-up. */
export function AuthHero({ title, subtitle }: { title: string; subtitle: string }) {
  const { wide } = useResponsive();
  return (
    <View style={styles.hero}>
      {/* On desktop the crest already sits in the top-left corner of the split layout */}
      {!wide && <CrestTile size={76} />}
      <View style={styles.eyebrowRow}>
        <View style={styles.rule} />
        <Text style={styles.eyebrow}>{BRAND.university.toUpperCase()}</Text>
        <View style={styles.rule} />
      </View>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      hitSlop={8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={styles.checkRow}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked && <Ionicons name="checkmark" size={13} color="#fff" />}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

/** "Don't have an account? Sign up" style footer line. */
export function AuthSwitch({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <Text style={styles.switchText}>
      {text}{' '}
      <Text onPress={onPress} accessibilityRole="link" style={styles.link}>{action}</Text>
    </Text>
  );
}

/** Full-width navy call to action for the auth screens. */
export const authButtonStyle = { backgroundColor: university.navy, borderColor: university.navy, borderRadius: 12, minHeight: 52 } as const;

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, marginBottom: spacing.xs },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  rule: { width: 18, height: 1, backgroundColor: university.gold },
  eyebrow: { fontFamily: university.serif, fontWeight: '700', fontSize: 11, letterSpacing: 2.2, color: university.navy },
  title: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 34, color: university.navy, textAlign: 'center', letterSpacing: -0.3 },
  subtitle: { ...type.body, color: university.slate, textAlign: 'center', paddingHorizontal: spacing.lg },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  box: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: university.slate, alignItems: 'center', justifyContent: 'center' },
  boxChecked: { backgroundColor: university.navy, borderColor: university.navy },
  checkLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary },
  switchText: { ...type.body, fontSize: 13, color: university.slate, textAlign: 'center' },
  link: { color: university.crimson, fontFamily: fonts.semibold },
});
