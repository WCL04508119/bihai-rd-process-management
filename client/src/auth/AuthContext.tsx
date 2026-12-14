import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppUserRecord } from '@shared/api.interface';
import { fetchMe, login as loginRequest, logout as logoutRequest } from '@client/src/api/appauth';
import {
  AUTH_EXPIRED_EVENT,
  clearAppToken,
  getAppToken,
  setAppToken,
} from './token';

interface AuthContextValue {
  user: AppUserRecord | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<AppUserRecord>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ME_QUERY_KEY = ['app-auth', 'me'] as const;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getAppToken()));

  const meQuery = useQuery<AppUserRecord>({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchMe,
    enabled: hasToken,
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    const handleExpired = () => {
      clearAppToken();
      setHasToken(false);
      queryClient.setQueryData(ME_QUERY_KEY, null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [queryClient]);

  const login = useCallback(
    async (username: string, password: string): Promise<AppUserRecord> => {
      const response = await loginRequest({ username, password });
      setAppToken(response.token);
      setHasToken(true);
      queryClient.setQueryData(ME_QUERY_KEY, response.user);
      return response.user;
    },
    [queryClient],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutRequest();
    } catch {
      // 退出时服务端会话可能已过期，本地清理即可
    }
    clearAppToken();
    setHasToken(false);
    queryClient.clear();
  }, [queryClient]);

  const refresh = useCallback(async (): Promise<void> => {
    await meQuery.refetch();
  }, [meQuery]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: hasToken && meQuery.isPending,
      login,
      logout,
      refresh,
    }),
    [hasToken, login, logout, meQuery.data, meQuery.isPending, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth 必须在 AuthProvider 内使用');
  return context;
};
