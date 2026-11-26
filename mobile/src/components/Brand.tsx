import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';

/** Northbridge University crest-style monogram (pure RN views, no image asset needed). */
export function Logo({ size = 56, inverted = false }: { size?: number; inverted?: boolean }) {
  const fg = inverted ? colors.primary : '#FFFFFF';
  const bg = inverted ? '#FFFFFF' : colors.primary;
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Northbridge University logo"
      style={[styles.crest, { width: size, height: size, borderRadius: size * 0.24, backgroundColor: bg, borderColor: inverted ? colors.primaryMuted : 'rgba(255,255,255,0.35)' }]}
    >
      <Text style={{ color: fg, fontFamily: fonts.bold, fontSize: size * 0.42, letterSpacing: -1, lineHeight: size * 0.5 }}>NB</Text>
      <View style={{ width: size * 0.5, height: 1.5, backgroundColor: colors.accent, marginTop: size * 0.02 }} />
      {/* The word mark is unreadable (and overflows) on small crests, so only show it from 50px up */}
      {size >= 50 && (
        <Text style={{ color: fg, fontFamily: fonts.semibold, fontSize: size * 0.1, letterSpacing: 1, marginTop: size * 0.03 }} numberOfLines={1}>UNIVERSITY</Text>
      )}
    </View>
  );
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <View>
      <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: light ? '#fff' : colors.text, letterSpacing: -0.3 }}>
        Campus<Text style={{ color: light ? colors.accent : colors.primary }}>Flow</Text>
      </Text>
      <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: light ? 'rgba(255,255,255,0.8)' : colors.textSecondary, letterSpacing: 0.4 }}>
        by Northbridge University
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  crest: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
