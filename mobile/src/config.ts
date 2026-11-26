import Constants from 'expo-constants';

/**
 * Where the app finds the CampusFlow API.
 *  1. EXPO_PUBLIC_API_URL from .env (use your hosted Render/Railway URL for the live demo)
 *  2. Otherwise, in development, the computer running Expo on port 5000 - works in Expo Go on a
 *     phone on the same Wi-Fi because we reuse the dev server's LAN address.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:5000`;
}

export const API_URL = resolveApiUrl();

export const BRAND = {
  university: 'Northbridge University',
  app: 'CampusFlow',
  tagline: 'Your campus, in one place.',
  campus: 'Harbourside Campus',
  // Branding photo (Unsplash licence) used on the welcome and home screens.
  campusImage: 'https://images.unsplash.com/photo-1562774053-701939374585?w=1200&q=80',
  supportEmail: 'help@northbridge.edu',
};
