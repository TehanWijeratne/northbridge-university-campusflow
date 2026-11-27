import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, spacing, type } from '@/theme';

/** Page wrapper: safe area, light blue-white background, optional scroll + pull-to-refresh, keyboard handling. */
export function Screen({
  children, scroll = true, refreshing, onRefresh, contentStyle, header, footer, edges = ['top'], bg,
}: {
  children: ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; contentStyle?: StyleProp<ViewStyle>;
  header?: ReactNode; footer?: ReactNode; edges?: ('top' | 'bottom')[]; bg?: string;
}) {
  return (
    <SafeAreaView style={[styles.root, bg ? { backgroundColor: bg } : null]} edges={edges}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.content, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Sticky bottom action area (e.g. "Submit request"). */
export function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>{children}</View>;
}

/** Top bar with back chevron, centred title and optional right action - mirrors the reference header. */
export function Header({ title, subtitle, right, back = true, onBack }: { title: string; subtitle?: string; right?: ReactNode; back?: boolean; onBack?: () => void }) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={10}
            onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
        )}
      </View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={[type.h3, { fontSize: 16 }]} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={type.caption} numberOfLines={1}>{subtitle}</Text>}
      </View>
      <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

/** Large left-aligned title used on tab root screens. */
/** The one "create" action for a list header: a compact blue pill with a plus and a short verb. */
export function HeaderAdd({ label = 'New', onPress, accessibilityLabel }: { label?: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}
    >
      <Ionicons name="add" size={18} color={colors.textOnPrimary} />
      <Text style={styles.addBtnText}>{label}</Text>
    </Pressable>
  );
}

export function PageTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={styles.pageTitle}>
      <View style={{ flex: 1 }}>
        <Text style={type.h1}>{title}</Text>
        {!!subtitle && <Text style={type.small}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingLeft: 10, paddingRight: 14, borderRadius: 18, backgroundColor: colors.primary },
  addBtnText: { color: colors.textOnPrimary, fontFamily: fonts.semibold, fontSize: 13 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.lg },
  footer: {
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: spacing.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, height: 56 },
  headerSide: { width: 84 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  pageTitle: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.md },
});
