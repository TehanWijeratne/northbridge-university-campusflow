import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { initials } from '@/lib/format';
import { colors, fonts, radius, shadow, spacing, statusTone, toneColors, type, type Tone } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------- Button ----------
type ButtonVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger' | 'accent';

export function Button({
  title, onPress, variant = 'primary', icon, loading, disabled, size = 'md', style, full = true, tint,
}: {
  title: string; onPress?: () => void; variant?: ButtonVariant; icon?: IconName; loading?: boolean; disabled?: boolean;
  size?: 'sm' | 'md'; style?: StyleProp<ViewStyle>; full?: boolean;
  /** Overrides the text/icon colour (e.g. white text on a dark photo background). */
  tint?: string;
}) {
  const v = { ...buttonVariants[variant], ...(tint ? { fg: tint } : null) };
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        { backgroundColor: v.bg, borderColor: v.border },
        !full && { alignSelf: 'flex-start' },
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
        isDisabled && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={v.fg} />}
          <Text style={[styles.buttonText, size === 'sm' && { fontSize: 13 }, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonVariants: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.textOnPrimary, border: colors.primary },
  soft: { bg: colors.primarySoft, fg: colors.primary, border: colors.primarySoft },
  outline: { bg: colors.surface, fg: colors.primary, border: colors.primaryMuted },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
  accent: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
};

// ---------- IconButton ----------
export function IconButton({ icon, onPress, color = colors.text, bg = colors.surface, size = 40, label, badge }: {
  icon: IconName; onPress?: () => void; color?: string; bg?: string; size?: number; label: string; badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={icon} size={size * 0.5} color={color} />
      {!!badge && (
        <View style={styles.badgeDot}>
          <Text style={styles.badgeDotText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ---------- Card ----------
export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const content = [styles.card, padded && { padding: spacing.lg }, style];
  if (!onPress) return <View style={content}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [...content, pressed && { opacity: 0.92, transform: [{ scale: 0.995 }] }]}>
      {children}
    </Pressable>
  );
}

// ---------- Badge ----------
export function Badge({ label, tone, icon, style }: { label: string; tone?: Tone; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const t = toneColors[tone ?? statusTone[label] ?? 'neutral'];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }, style]}>
      {icon ? <Ionicons name={icon} size={12} color={t.fg} /> : <View style={[styles.badgeDotSmall, { backgroundColor: t.fg }]} />}
      <Text style={[styles.badgeText, { color: t.fg }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

// ---------- Chips ----------
export function Chip({ label, selected, onPress, icon, count }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName; count?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && { opacity: 0.8 }]}
    >
      {icon && <Ionicons name={icon} size={14} color={selected ? '#fff' : colors.textSecondary} />}
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
      {count !== undefined && <Text style={[styles.chipCount, selected && { color: colors.primaryMuted }]}>{count}</Text>}
    </Pressable>
  );
}

export function ChipRow<T extends string>({ options, value, onChange, allLabel = 'All', counts, style, leading }: {
  options: readonly T[]; value: T | ''; onChange: (v: T | '') => void; allLabel?: string | null; counts?: Partial<Record<string, number>>; style?: StyleProp<ViewStyle>;
  /** Rendered before the chips, e.g. a FilterButton. */
  leading?: ReactNode;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[{ gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 4 }, style]}>
      {leading}
      {allLabel !== null &&<Chip label={allLabel} selected={value === ''} onPress={() => onChange('')} />}
      {options.map((o) => (
        <Chip key={o} label={o} selected={value === o} onPress={() => onChange(value === o && allLabel !== null ? '' : o)} count={counts?.[o]} />
      ))}
    </ScrollView>
  );
}

// ---------- Segmented control: the selected segment is a raised white tab with navy text ----------
export function Segmented<T extends string>({ options, value, onChange, style }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.segment, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(o.value)} style={[styles.segmentItem, active && styles.segmentItemActive]}>
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Avatar ----------
export function Avatar({ name, uri, size = 44, style }: { name: string; uri?: string | null; size?: number; style?: StyleProp<ViewStyle> }) {
  // Every fill keeps white initials readable (>= 4.5:1).
  const palette = [colors.primary, colors.crimson, colors.info, colors.success, colors.warning, colors.accentInk];
  const bg = palette[name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={150} accessibilityLabel={name} />
      ) : (
        <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: size * 0.36 }}>{initials(name)}</Text>
      )}
    </View>
  );
}

// ---------- Section header ("Events ... See all") ----------
export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={type.h3}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={[type.smallMedium, { color: colors.primary }]}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

// ---------- Info row ----------
export function InfoRow({ icon, label, value, last }: { icon: IconName; label: string; value?: string | null; last?: boolean }) {
  if (!value) return null;
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={17} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={type.caption}>{label}</Text>
        <Text style={[type.bodyMedium, { marginTop: 1 }]}>{value}</Text>
      </View>
    </View>
  );
}

// ---------- List row ----------
export function ListRow({ icon, iconColor = colors.primary, iconBg = colors.primarySoft, title, subtitle, right, onPress, last }: {
  icon: IconName; iconColor?: string; iconBg?: string; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => [styles.listRow, !last && styles.infoRowBorder, pressed && { backgroundColor: colors.surfaceAlt }]}>
      <View style={[styles.listIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={19} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={type.bodyMedium}>{title}</Text>
        {!!subtitle && <Text style={type.small}>{subtitle}</Text>}
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={18} color={colors.iconMuted} />)}
    </Pressable>
  );
}

// ---------- States ----------
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[type.small, { marginTop: spacing.md }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', title, message, action, onAction, compact }: {
  icon?: IconName; title: string; message?: string; action?: string; onAction?: () => void; compact?: boolean;
}) {
  return (
    <View style={[styles.center, compact && { paddingVertical: spacing.xxl, flex: 0 }]}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.primary} />
      </View>
      <Text style={[type.h3, { textAlign: 'center' }]}>{title}</Text>
      {!!message && <Text style={[type.small, { textAlign: 'center', marginTop: 4, maxWidth: 280 }]}>{message}</Text>}
      {action && onAction && <Button title={action} onPress={onAction} variant="soft" size="sm" full={false} style={{ marginTop: spacing.lg, alignSelf: 'center' }} />}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="cloud-offline-outline" size={30} color={colors.danger} />
      </View>
      <Text style={[type.h3, { textAlign: 'center' }]}>Couldn’t load this</Text>
      <Text style={[type.small, { textAlign: 'center', marginTop: 4, maxWidth: 280 }]}>{message}</Text>
      {onRetry && <Button title="Try again" icon="refresh" onPress={onRetry} variant="soft" size="sm" full={false} style={{ marginTop: spacing.lg, alignSelf: 'center' }} />}
    </View>
  );
}

export function Banner({ tone = 'info', icon = 'information-circle', text, style }: { tone?: Tone; icon?: IconName; text: string; style?: StyleProp<ViewStyle> }) {
  const t = toneColors[tone];
  return (
    <View style={[styles.banner, { backgroundColor: t.bg }, style]}>
      <Ionicons name={icon} size={18} color={t.fg} />
      <Text style={[type.small, { color: t.fg, flex: 1 }]}>{text}</Text>
    </View>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[type.label, { marginBottom: 6 }, style]}>{children}</Text>;
}

// ---------- Stat tile ----------
export function StatTile({ icon, label, value, tone = 'primary', onPress, hint }: { icon: IconName; label: string; value: string | number; tone?: Tone; onPress?: () => void; hint?: string }) {
  const t = toneColors[tone];
  return (
    <Card onPress={onPress} style={{ flex: 1, minWidth: 140 }}>
      <View style={[styles.statIcon, { backgroundColor: t.bg }]}>
        <Ionicons name={icon} size={18} color={t.fg} />
      </View>
      <Text style={[type.h1, { marginTop: spacing.md }]}>{value}</Text>
      <Text style={type.small} numberOfLines={1}>{label}</Text>
      {!!hint && <Text style={[type.caption, { color: t.fg, marginTop: 2 }]}>{hint}</Text>}
    </Card>
  );
}

export const styles = StyleSheet.create({
  button: {
    minHeight: 52, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.xl,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
  },
  buttonSm: { minHeight: 38, paddingHorizontal: spacing.lg, borderRadius: radius.pill },
  buttonText: { fontFamily: fonts.semibold, fontSize: 15 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, ...shadow.card },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeDotSmall: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontFamily: fonts.medium, fontSize: 12 },
  badgeDot: { position: 'absolute', top: 2, right: 2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeDotText: { color: colors.onAccent, fontSize: 9, fontFamily: fonts.semibold },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: radius.pill,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSecondary },
  chipCount: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  segment: { flexDirection: 'row', backgroundColor: colors.divider, borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentItemActive: { backgroundColor: colors.surface, ...shadow.card },
  segmentText: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSecondary },
  segmentTextActive: { color: colors.primary, fontFamily: fonts.semibold },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  infoRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  infoIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  listIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, minHeight: 260 },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
