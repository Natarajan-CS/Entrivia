import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000');

const SESSION_KEY = 'entrivia_mobile_session';
const API_URL_KEY = 'entrivia_mobile_api_url';

let memorySession = null;
let currentBaseUrl = DEFAULT_API_URL;

export const api = axios.create({
  baseURL: currentBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export function getApiUrl() {
  return currentBaseUrl;
}

export async function setApiUrl(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  if (!cleaned) return currentBaseUrl;
  currentBaseUrl = cleaned;
  api.defaults.baseURL = cleaned;
  if (Platform.OS !== 'web') {
    await SecureStore.setItemAsync(API_URL_KEY, cleaned);
  }
  return cleaned;
}

export async function loadSavedApiUrl() {
  if (Platform.OS !== 'web') {
    const saved = await SecureStore.getItemAsync(API_URL_KEY);
    if (saved) {
      currentBaseUrl = saved;
      api.defaults.baseURL = saved;
    }
  }
  return currentBaseUrl;
}

export async function saveSession(session) {
  memorySession = session;
  const serialized = JSON.stringify(session);
  if (Platform.OS === 'web') {
    try {
      sessionStorage.setItem(SESSION_KEY, serialized);
    } catch {
      // ignore storage errors on web
    }
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, serialized);
}

export async function getStoredSession() {
  if (Platform.OS === 'web') {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : memorySession;
    } catch {
      return memorySession;
    }
  }
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearSession() {
  memorySession = null;
  if (Platform.OS === 'web') {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export function extractErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || 'Invalid input').join(', ');
  }
  if (!error?.response) {
    return `Cannot reach backend (${currentBaseUrl}). Check your server URL or Wi-Fi connection.`;
  }
  return 'Something went wrong. Please try again.';
}
