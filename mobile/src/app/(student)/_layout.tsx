import { Stack } from 'expo-router';
import { Constrained, MAX_WIDTH } from '@/lib/layout';
import { colors } from '@/theme';

export const unstable_settings = { anchor: '(tabs)' };

export default function StudentLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}
      // Pushed screens (forms, lists) sit in a centred panel on desktop; the tab group handles its own layout.
      screenLayout={({ children, route }) => (route.name === '(tabs)' ? children : <Constrained maxWidth={MAX_WIDTH.panel} framed>{children}</Constrained>)}
    />
  );
}
