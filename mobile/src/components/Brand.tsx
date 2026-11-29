import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, university } from '@/theme';

const CREST = require('../../assets/brand/crest.svg');

/** The official full-colour Northbridge crest (shield is 116 x 144). */
export function Crest({ height = 64 }: { height?: number }) {
  return (
    <Image
      source={CREST}
      style={{ height, width: height * (116 / 144) }}
      contentFit="contain"
      accessibilityRole="image"
      accessibilityLabel="Northbridge University crest"
    />
  );
}

/** App-icon style tile: the crest on a navy rounded square with a gold keyline. */
export function CrestTile({ size = 72 }: { size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.26 }]}>
      <Crest height={size * 0.72} />
    </View>
  );
}

/** Northbridge University logo: the crest tile. `inverted` adds a light keyline for dark/photo backgrounds. */
export function Logo({ size = 56, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <View style={inverted ? { borderRadius: size * 0.3, padding: 2, backgroundColor: 'rgba(255,255,255,0.18)' } : undefined}>
      <CrestTile size={size} />
    </View>
  );
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <View>
      <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: light ? '#fff' : colors.primary, letterSpacing: -0.3 }}>
        Campus<Text style={{ color: light ? colors.accent : colors.crimson }}>Flow</Text>
      </Text>
      <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: light ? 'rgba(255,255,255,0.8)' : colors.textSecondary, letterSpacing: 0.4 }}>
        by Northbridge University
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center', justifyContent: 'center', backgroundColor: university.navy,
    borderWidth: 1, borderColor: 'rgba(184,146,66,0.55)',
    shadowColor: university.navy, shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
});
