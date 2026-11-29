import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the app finds the CampusFlow API.
 *
 *   Production builds (__DEV__ = false)  -> EXPO_PUBLIC_API_URL          (your Render URL, required)
 *   Development (expo start / Expo Go):
 *     EXPO_PUBLIC_USE_PRODUCTION_API=true -> EXPO_PUBLIC_API_URL          (test the phone against Render)
 *     otherwise                           -> EXPO_PUBLIC_DEV_API_URL, or the computer running Expo on port 5000
 *
 * Values come from mobile/.env (git-ignored). They are public URLs, never secrets:
 * anything named EXPO_PUBLIC_* is bundled into the app, so no keys or passwords may go there.
 */
const PROD_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '') ?? '';
const DEV_URL = process.env.EXPO_PUBLIC_DEV_API_URL?.trim().replace(/\/$/, '') ?? '';
const USE_PROD_IN_DEV = process.env.EXPO_PUBLIC_USE_PRODUCTION_API === 'true';

function lanDevUrl(): string {
  // Expo Go on a phone reaches the dev server through the computer's LAN address (e.g. 192.168.1.20:8081).
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:5000`;
}

function resolveApiUrl(): { url: string; mode: 'production' | 'development'; problem?: string } {
  if (!__DEV__ || USE_PROD_IN_DEV) {
    if (!PROD_URL) return { url: '', mode: 'production', problem: 'EXPO_PUBLIC_API_URL is not set. Add your Render backend URL to mobile/.env and restart Expo.' };
    // A phone cannot reach the computer's localhost (a browser on the same computer can, e.g. for local web testing).
    const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(PROD_URL);
    if (Platform.OS !== 'web' && isLocal) return { url: PROD_URL, mode: 'production', problem: 'EXPO_PUBLIC_API_URL points to localhost, which a phone cannot reach. Use your Render URL.' };
    // Production traffic carries the sign-in token, so it must be encrypted. Only a local web test may use http.
    if (!PROD_URL.startsWith('https://') && !(Platform.OS === 'web' && isLocal)) {
      return { url: '', mode: 'production', problem: 'EXPO_PUBLIC_API_URL must start with https:// (the API refuses unencrypted connections).' };
    }
    return { url: PROD_URL, mode: 'production' };
  }
  return { url: DEV_URL || lanDevUrl(), mode: 'development' };
}

const resolved = resolveApiUrl();
export const API_URL = resolved.url;
export const API_MODE = resolved.mode;
/** Set when the API address is misconfigured - shown on the sign-in screen instead of failing silently. */
export const API_CONFIG_PROBLEM = resolved.problem;

export const BRAND = {
  university: 'Northbridge University',
  app: 'CampusFlow',
  tagline: 'Your campus, in one place.',
  campus: 'Harbourside Campus',
  // Branding photo (Unsplash licence) used on the welcome and home screens.
  campusImage: 'https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?w=2400&q=85&auto=format&fit=crop',
  supportEmail: 'help@northbridge.edu',
};
