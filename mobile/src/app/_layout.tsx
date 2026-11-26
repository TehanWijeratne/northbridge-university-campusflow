import {
  Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { FeedbackProvider } from '@/context/FeedbackContext';
import { colors } from '@/theme';

// Keep the native splash screen up until fonts are loaded and the saved session is checked.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FeedbackProvider>
          <StatusBar style="dark" />
          <RootNavigator ready={fontsLoaded || !!fontError} />
        </FeedbackProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

/**
 * Role-based navigation. Each Stack.Protected group is only reachable when its guard is true;
 * if the guard flips (login, logout, token expiry) Expo Router redirects automatically.
 *   signed out -> (auth) screens
 *   student    -> (student) tabs + student-only screens
 *   admin      -> /admin tabs + admin-only screens
 */
function RootNavigator({ ready }: { ready: boolean }) {
  const { user, initialising } = useAuth();

  useEffect(() => {
    if (ready && !initialising) SplashScreen.hide();
  }, [ready, initialising]);

  if (!ready || initialising) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}>
      {/* First screen here is where signed-out users land */}
      <Stack.Protected guard={!user}>
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>

      {/* "/" lives here, so a signed-out visitor to "/" is sent to the welcome screen
          (an admin bounced from here then falls through to the first screen they can access: /admin) */}
      <Stack.Protected guard={user?.role === 'student'} redirectTo="/welcome">
        <Stack.Screen name="(student)" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={user?.role === 'admin'}>
        <Stack.Screen name="admin" options={{ animation: 'fade' }} />
      </Stack.Protected>

      {/* Detail screens shared by both roles (actions inside adapt to the role) */}
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="facility/[id]" />
        <Stack.Screen name="reservation/[id]" />
        <Stack.Screen name="payment/[id]" />
        <Stack.Screen name="request/[id]" />
        <Stack.Screen name="visitor/[id]" />
        <Stack.Screen name="staff/[id]" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="change-password" />
      </Stack.Protected>
    </Stack>
  );
}
