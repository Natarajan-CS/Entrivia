import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  clearSession,
  getStoredSession,
  loadSavedApiUrl,
  saveSession,
} from '../services/api';

const AuthContext = createContext(null);

const ROLE_ENDPOINTS = {
  employee: {
    login: '/auth/employee/login',
    me: '/auth/employee/me',
  },
  resident: {
    login: '/auth/resident/login',
    me: '/auth/resident/me',
  },
  security_guard: {
    login: '/auth/security-guard/login',
    me: '/auth/security-guard/me',
  },
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        await loadSavedApiUrl();
        const stored = await getStoredSession();
        if (stored?.token && stored?.role && ROLE_ENDPOINTS[stored.role]) {
          const response = await api.get(ROLE_ENDPOINTS[stored.role].me, {
            headers: { Authorization: `Bearer ${stored.token}` },
          });
          if (!cancelled) {
            const nextSession = {
              token: stored.token,
              role: stored.role,
              profile: response.data,
            };
            setSession(nextSession);
            await saveSession(nextSession);
          }
        }
      } catch {
        await clearSession();
        if (!cancelled) setSession(null);
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (role, email, password) => {
    const endpoints = ROLE_ENDPOINTS[role];
    if (!endpoints) {
      throw new Error('Unsupported role selected.');
    }

    const loginRes = await api.post(endpoints.login, {
      email: email.trim().toLowerCase(),
      password,
    });

    const token = loginRes.data?.access_token;
    if (!token || typeof token !== 'string') {
      throw new Error(
        'Invalid server response. Make sure the Server URL points to your FastAPI backend (port 8000), not Expo Metro (port 8081).'
      );
    }

    const meRes = await api.get(endpoints.me, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!meRes.data || typeof meRes.data !== 'object' || !meRes.data.email) {
      throw new Error('Could not load user profile from the backend server.');
    }

    const nextSession = {
      token,
      role,
      profile: meRes.data,
    };

    await saveSession(nextSession);
    setSession(nextSession);
    return nextSession;
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    setSession(null);
  }, []);

  const authRequest = useCallback(
    (method, url, data) => {
      return api({
        method,
        url,
        data,
        headers: session?.token
          ? { Authorization: `Bearer ${session.token}` }
          : undefined,
      });
    },
    [session?.token]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        bootstrapping,
        login,
        logout,
        authRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
