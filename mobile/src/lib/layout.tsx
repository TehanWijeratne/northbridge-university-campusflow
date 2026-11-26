import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors } from '@/theme';

/** Breakpoints for the web/desktop & tablet layout. Phones are always < 900px wide. */
export const BREAKPOINT = { wide: 900, desktop: 1200 } as const;

/** Max content widths so screens don't stretch edge-to-edge on large monitors. */
export const MAX_WIDTH = { page: 1120, panel: 760 } as const;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  return { width, height, wide: width >= BREAKPOINT.wide, desktop: width >= BREAKPOINT.desktop };
}

/**
 * Centres a screen in a column of at most `maxWidth` on wide windows; a no-op on phones.
 * Used as a navigator `screenLayout`, so every screen gets it without per-screen changes.
 * `framed` adds hairline side borders so detail/form screens read as a panel on desktop.
 */
export function Constrained({ children, maxWidth, framed = false }: { children: ReactNode; maxWidth: number; framed?: boolean }) {
  const { wide } = useResponsive();
  if (!wide) return <>{children}</>;
  return (
    <View style={styles.outer}>
      <View style={[styles.inner, { maxWidth }, framed && styles.framed]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  inner: { flex: 1, width: '100%', overflow: 'hidden' },
  framed: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
});
