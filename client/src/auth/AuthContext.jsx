import { createContext, useContext, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler } from '../api/client.js';
import { clearSession, loadSession, saveSession } from './storage.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  function logout() {
    clearSession();
    setSession(null);
  }

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, []);

  async function login(email, password) {
    const result = await api.post('/api/auth/login', { email, password });
    saveSession(result);
    setSession(result);
  }

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
