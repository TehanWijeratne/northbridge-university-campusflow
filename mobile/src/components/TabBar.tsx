import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, StyleSheet, View } from 'react-native';
import { colors, fonts } from '@/theme';
import type { IconName } from './ui/primitives';

/**
 * Purple bottom bar where the active tab sits in a white pill - matches the reference design.
 * Implemented with the standard Tabs options so navigation behaviour stays native.
 */
export function tabIcon(icon: IconName, activeIcon: IconName) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={[styles.pill, focused && styles.pillActive]}>
        <Ionicons name={focused ? activeIcon : icon} size={21} color={focused ? colors.primary : 'rgba(255,255,255,0.82)'} />
      </View>
    );
  }
  return TabIcon;
}

export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: '#FFFFFF',
  tabBarInactiveTintColor: 'rgba(255,255,255,0.72)',
  tabBarStyle: {
    backgroundColor: colors.primary,
    borderTopWidth: 0,
    height: Platform.OS === 'ios' ? 92 : 80,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    position: 'absolute' as const,
    shadowColor: '#3F1C61',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, marginTop: 4 },
  tabBarItemStyle: { height: 58 },
  sceneStyle: { backgroundColor: colors.background },
};

/** Bottom padding for tab screens so content isn't hidden behind the floating bar. */
export const TAB_BAR_SPACE = 110;

const styles = StyleSheet.create({
  pill: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: '#FFFFFF' },
});
