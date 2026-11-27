import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, StyleSheet, View } from 'react-native';
import { colors, fonts } from '@/theme';
import type { IconName } from './ui/primitives';

/**
 * White bottom bar: the active tab gets a soft blue indicator behind a filled blue icon and a
 * blue label; inactive tabs are outlined icons in secondary text colour.
 * Implemented with the standard Tabs options so navigation behaviour stays native.
 */
export function tabIcon(icon: IconName, activeIcon: IconName) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={[styles.pill, focused && styles.pillActive]}>
        <Ionicons name={focused ? activeIcon : icon} size={22} color={focused ? colors.primary : colors.textSecondary} />
      </View>
    );
  }
  // Expose the icon names so the desktop SideNav can draw them in its own style.
  return Object.assign(TabIcon, { icons: { icon, activeIcon } });
}

export function tabIconNames(fn: unknown): { icon: IconName; activeIcon: IconName } | undefined {
  return (fn as { icons?: { icon: IconName; activeIcon: IconName } } | undefined)?.icons;
}

export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textSecondary,
  tabBarStyle: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    height: Platform.OS === 'ios' ? 90 : 76,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 28 : 10,
    position: 'absolute' as const,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, marginTop: 4 },
  tabBarItemStyle: { height: 58 },
  sceneStyle: { backgroundColor: colors.background },
};

/** Bottom padding for tab screens so content isn't hidden behind the bar. */
export const TAB_BAR_SPACE = 104;

const styles = StyleSheet.create({
  pill: { width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.primarySoft },
});
