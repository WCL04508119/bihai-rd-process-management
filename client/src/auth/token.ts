import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';

const TOKEN_KEY = 'rd_app_token';
export const AUTH_EXPIRED_EVENT = 'app-auth-expired';

export const getAppToken = (): string | null => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAppToken = (token: string): void => {
  window.localStorage.setItem(TOKEN_KEY, token);
};

export const clearAppToken = (): void => {
  window.localStorage.removeItem(TOKEN_KEY);
};

axiosForBackend.interceptors.request.use((config) => {
  const token = getAppToken();
  if (token) {
    config.headers.set('X-App-Auth-Token', `Bearer ${token}`);
  }
  return config;
});

axiosForBackend.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const status = (error as { response?: { status?: number } } | undefined)?.response?.status;
    if (status === 401) {
      clearAppToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);
