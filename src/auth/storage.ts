import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'hridayampsp_access_token';
const ROLE_KEY = 'hridayampsp_role';
const GUARD_KEY = 'hridayampsp_guard';

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  async saveSession(token: string, role: string, guard: string): Promise<void> {
    await Promise.all([
      setItem(TOKEN_KEY, token),
      setItem(ROLE_KEY, role),
      setItem(GUARD_KEY, guard),
    ]);
  },

  async getToken(): Promise<string | null> {
    return getItem(TOKEN_KEY);
  },

  async getRole(): Promise<string | null> {
    return getItem(ROLE_KEY);
  },

  async getGuard(): Promise<string | null> {
    return getItem(GUARD_KEY);
  },

  async clearSession(): Promise<void> {
    await Promise.all([
      deleteItem(TOKEN_KEY),
      deleteItem(ROLE_KEY),
      deleteItem(GUARD_KEY),
    ]);
  },
};
