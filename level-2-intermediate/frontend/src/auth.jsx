import { createContext, use, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // The cookie is not readable from JavaScript, so ask the API who is logged in.
  useEffect(() => {
    api('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const value = {
    user,
    loading,
    login: async (values) => setUser((await api('/auth/login', { method: 'POST', body: values })).data),
    signup: async (values) => setUser((await api('/auth/signup', { method: 'POST', body: values })).data),
    logout: async () => {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
