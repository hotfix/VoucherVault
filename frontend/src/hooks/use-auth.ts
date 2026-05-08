'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, User } from '@/lib/api';

export function useAuth(redirectIfNotAuth = true) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('vv_token');
    const userStr = localStorage.getItem('vv_user');

    if (!token || !userStr) {
      if (redirectIfNotAuth) router.replace('/login');
      setLoading(false);
      return;
    }

    try {
      setUser(JSON.parse(userStr));
    } catch {
      localStorage.removeItem('vv_token');
      localStorage.removeItem('vv_user');
      if (redirectIfNotAuth) router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router, redirectIfNotAuth]);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('vv_token', data.access_token);
    localStorage.setItem('vv_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (email: string, name: string, password: string) => {
    const { data } = await api.post('/auth/register', { email, name, password });
    localStorage.setItem('vv_token', data.access_token);
    localStorage.setItem('vv_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('vv_token');
    localStorage.removeItem('vv_user');
    router.replace('/login');
  };

  return { user, loading, login, register, logout };
}
