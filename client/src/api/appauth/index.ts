import { apiGet, apiPatch, apiPost } from '@client/src/api/client';
import type {
  AppUserOption,
  AppUserRecord,
  ChangePasswordRequest,
  CreateAppUserRequest,
  LoginRequest,
  LoginResponse,
  ResetPasswordRequest,
  UpdateAppUserRequest,
} from '@shared/api.interface';

export const login = (body: LoginRequest): Promise<LoginResponse> =>
  apiPost<LoginResponse>('/api/app-auth/login', body);

export const fetchMe = (): Promise<AppUserRecord> => apiGet<AppUserRecord>('/api/app-auth/me');

export const logout = (): Promise<{ success: boolean }> =>
  apiPost<{ success: boolean }>('/api/app-auth/logout');

export const changePassword = (body: ChangePasswordRequest): Promise<{ success: boolean }> =>
  apiPost<{ success: boolean }>('/api/app-auth/change-password', body);

export const fetchUserOptions = (): Promise<AppUserOption[]> =>
  apiGet<AppUserOption[]>('/api/app-auth/options');

export const fetchUsers = (keyword?: string): Promise<AppUserRecord[]> =>
  apiGet<AppUserRecord[]>('/api/app-auth/users', keyword ? { keyword } : undefined);

export const createUser = (body: CreateAppUserRequest): Promise<AppUserRecord> =>
  apiPost<AppUserRecord>('/api/app-auth/users', body);

export const updateUser = (id: string, body: UpdateAppUserRequest): Promise<AppUserRecord> =>
  apiPatch<AppUserRecord>(`/api/app-auth/users/${id}`, body);

export const resetPassword = (
  id: string,
  body: ResetPasswordRequest,
): Promise<{ success: boolean }> =>
  apiPost<{ success: boolean }>(`/api/app-auth/users/${id}/reset-password`, body);
