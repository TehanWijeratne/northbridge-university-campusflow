import Ionicons from '@expo/vector-icons/Ionicons';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing, type } from '@/theme';
import { Logo, Wordmark } from './Brand';
import { tabIconNames } from './TabBar';
import { Avatar } from './ui/primitives';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/**
 * Desktop/tablet replacement for the bottom tab bar: a fixed left sidebar.
 * Uses the same tab routes and icons, so navigation behaviour is identical.
 */
export function SideNav({ state, descriptors, navigateToTab }: TabBarProps) {
  const { user } = useAuth();
  return (
    <View style={styles.root} accessibilityRole="tablist">
      <View style={styles.brand}>
        <Logo size={40} />
        <Wordmark />
      </View>

      <Text style={styles.section}>{user?.role === 'admin' ? 'ADMIN CONSOLE' : 'MENU'}</Text>
      <View style={{ gap: 4 }}>
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const focused = state.index === i;
          const names = tabIconNames(options.tabBarIcon);
          const label = typeof options.title === 'string' ? options.title : route.name;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => navigateToTab(route.key)}
              style={(state) => [styles.item, ((state as { hovered?: boolean }).hovered || state.pressed) && !focused && styles.itemHover, focused && styles.itemActive]}
            >
              {names && <Ionicons name={focused ? names.activeIcon : names.icon} size={20} color={focused ? colors.primary : colors.textSecondary} />}
              <Text style={[styles.label, focused && styles.labelActive]}>{label}</Text>
              {focused && <View style={styles.dot} />}
            </Pressable>
          );
        })}
      </View>

      {user && (
        <View style={styles.user}>
          <Avatar name={user.name} uri={user.avatar?.url} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={type.bodyMedium} numberOfLines={1}>{user.name}</Text>
            <Text style={type.caption} numberOfLines={1}>{user.role === 'admin' ? 'Administrator' : user.studentId}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

export const SIDENAV_WIDTH = 248;

const styles = StyleSheet.create({
  root: {
    width: SIDENAV_WIDTH, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.border,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.xl,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xs, marginBottom: spacing.xxl },
  section: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.textMuted, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, height: 46, paddingHorizontal: spacing.md, borderRadius: radius.md },
  itemHover: { backgroundColor: colors.surfaceAlt },
  itemActive: { backgroundColor: colors.primarySoft },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSecondary, flex: 1 },
  labelActive: { color: colors.primary, fontFamily: fonts.semibold },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  user: {
    marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md,
    borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.divider,
  },
});
