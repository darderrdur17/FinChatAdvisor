import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, initIdentity } from './api';
import { clearAuthSession, getAuthToken, getAuthUser, setAuthSession } from './session';
import AuthModal from '../components/AuthModal';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await initIdentity();
      const [token, storedUser] = await Promise.all([getAuthToken(), getAuthUser()]);
      if (!active) return;
      if (token) {
        try {
          const data = await authApi.me();
          if (!active) return;
          setUser(data.user);
          if (storedUser?.id !== data.user.id) await setAuthSession(data);
        } catch (error) {
          await clearAuthSession();
          if (active) setUser(null);
        }
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (error) {
      // Clear locally even if the token already expired.
    }
    await clearAuthSession();
    setUser(null);
  }, []);

  /**
   * Delete the account on the server and drop the local session.
   * Both app stores require an in-app account deletion path.
   */
  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount();
    await clearAuthSession();
    setUser(null);
  }, []);

  const value = {
    user,
    ready,
    openAuth: () => setAuthOpen(true),
    closeAuth: () => setAuthOpen(false),
    signOut,
    deleteAccount,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal visible={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={setUser} />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
