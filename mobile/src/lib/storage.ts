import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Token storage: the device's encrypted keychain/keystore (expo-secure-store) on iOS/Android.
 * SecureStore is not available on web, so the web preview uses sessionStorage: the token survives
 * a page refresh but is gone when the tab closes, instead of sitting in localStorage indefinitely.
 */
export const tokenStorage = {
  async get(key: string) {
    if (Platform.OS === 'web') {
      try {
        // One-time clean-up: older builds kept the token in localStorage. Never read it from there.
        globalThis.localStorage?.removeItem(key);
        return globalThis.sessionStorage?.getItem(key) ?? null;
      } catch { return null; }
    }
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string) {
    if (Platform.OS === 'web') {
      try { globalThis.sessionStorage?.setItem(key, value); } catch { /* ignore */ }
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string) {
    if (Platform.OS === 'web') {
      try {
        globalThis.sessionStorage?.removeItem(key);
        globalThis.localStorage?.removeItem(key);
      } catch { /* ignore */ }
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};
