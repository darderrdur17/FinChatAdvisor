import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'fca:sessionToken';
const USER_KEY = 'fca:sessionUser';
const ANON_ID_KEY = 'fca:anonymousId';

const memory = new Map();

async function readValue(key) {
  try {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined'
        ? window.localStorage.getItem(key)
        : (memory.get(key) ?? null);
    }
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    return memory.get(key) ?? null;
  }
}

async function writeValue(key, value) {
  memory.set(key, value);
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        if (value === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
      }
      return;
    }
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
  } catch (error) {
    // SecureStore can be unavailable in Expo Go web or restricted environments.
  }
}

export async function getAuthToken() {
  return readValue(TOKEN_KEY);
}

export async function getAuthUser() {
  try {
    const raw = await readValue(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

export async function setAuthSession({ token, user }) {
  await Promise.all([writeValue(TOKEN_KEY, token), writeValue(USER_KEY, JSON.stringify(user))]);
}

export async function clearAuthSession() {
  await Promise.all([writeValue(TOKEN_KEY, null), writeValue(USER_KEY, null)]);
}

/** Persist the anonymous identity across app restarts on native devices. */
export async function restoreAnonymousId(fallbackId) {
  const stored = await readValue(ANON_ID_KEY);
  if (stored) return stored;
  await writeValue(ANON_ID_KEY, fallbackId);
  return fallbackId;
}
