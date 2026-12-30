import { createContext, use, useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // The cookie is not readable from JavaScript, so ask the API who is logged in.
  const refresh = useCallback(() => api('/auth/me')
    .then(({ data }) => setUser(data))
    .catch((error) => { if (error.status === 401) setUser(null); }), []);

  useEffect(() => { refresh().finally(() => setLoading(false)); }, [refresh]);

  const value = {
    user,
    loading,
    refresh,
    updateProfile: async (values) => setUser((await api('/auth/me', { method: 'PATCH', body: values })).data),
    login: async (values) => setUser((await api('/auth/login', { method: 'POST', body: values })).data),
    signup: async (values) => setUser((await api('/auth/signup', { method: 'POST', body: values })).data),
    logout: async () => {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
