import { useQuery } from '@tanstack/react-query';
import type { AppUserOption } from '@shared/api.interface';
import { fetchUserOptions } from '@client/src/api/appauth';

export const APP_USER_OPTIONS_KEY = ['app-auth', 'options'] as const;

export const useAppUserOptions = () =>
  useQuery<AppUserOption[]>({
    queryKey: APP_USER_OPTIONS_KEY,
    queryFn: fetchUserOptions,
    staleTime: 5 * 60_000,
  });
