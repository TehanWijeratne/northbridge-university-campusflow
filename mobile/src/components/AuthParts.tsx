import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '@/lib/layout';
import { colors, fonts, spacing, type } from '@/theme';
import { Logo } from './Brand';

/** Centred crest in a soft blue halo + title + subtitle, shared by sign-in and sign-up. */
export function AuthHero({ title, subtitle }: { title: string; subtitle: string }) {
  const { wide } = useResponsive();
  return (
    <View style={styles.hero}>
      {/* On desktop the logo already sits in the top-left corner of the split layout */}
      {!wide && <View style={styles.haloOuter}>
        <View style={styles.haloInner}>
          <Logo size={46} />
        </View>
      </View>}
      <Text style={styles.title}>{title}</Text>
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
        {checked && <Ionicons name="checkmark" size={14} color="#fff" />}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

/** "Don't have an account? Sign up" style footer line. */
export function AuthSwitch({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <Text style={[type.small, { textAlign: 'center' }]}>
      {text}{' '}
      <Text onPress={onPress} accessibilityRole="link" style={styles.link}>{action}</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  haloOuter: { width: 104, height: 104, borderRadius: 52, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  haloInner: { width: 78, height: 78, borderRadius: 39, backgroundColor: colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.text, textAlign: 'center' },
  subtitle: { ...type.body, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.lg },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  boxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  link: { color: colors.primary, fontFamily: fonts.semibold },
});
