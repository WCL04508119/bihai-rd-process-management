import type { AxiosResponse } from 'axios';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface ErrorPayload {
  error?: { message?: string; fieldErrors?: Record<string, string[]> };
}

const readServerMessage = (data: unknown): string | null => {
  const payload = data as ErrorPayload | undefined;
  const message = payload?.error?.message;
  if (typeof message === 'string' && message.trim().length > 0) return message;
  const fieldErrors = payload?.error?.fieldErrors;
  if (fieldErrors && typeof fieldErrors === 'object') {
    const first = Object.values(fieldErrors)[0];
    if (Array.isArray(first) && first.length > 0) return first[0];
  }
  return null;
};

const handle = <T>(response: AxiosResponse<T>): T => {
  if (response.status === 403) {
    throw new ApiError(readServerMessage(response.data) ?? '没有访问该资料的权限', 403);
  }
  return response.data;
};

export const apiGet = async <T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<T> => {
  const response = await axiosForBackend.get<T>(url, { params });
  return handle(response);
};

export const apiPost = async <T>(url: string, body?: unknown): Promise<T> => {
  const response = await axiosForBackend.post<T>(url, body ?? {});
  return handle(response);
};

export const apiPatch = async <T>(url: string, body?: unknown): Promise<T> => {
  const response = await axiosForBackend.patch<T>(url, body ?? {});
  return handle(response);
};

export const apiPut = async <T>(url: string, body?: unknown): Promise<T> => {
  const response = await axiosForBackend.put<T>(url, body ?? {});
  return handle(response);
};

export const apiDelete = async <T>(url: string): Promise<T> => {
  const response = await axiosForBackend.delete<T>(url);
  return handle(response);
};

export const getApiErrorMessage = (error: unknown, fallback = '操作失败，请稍后重试'): string => {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) {
    const response = (error as { response?: { data?: unknown } }).response;
    const serverMessage = readServerMessage(response?.data);
    if (serverMessage) return serverMessage;
    return error.message;
  }
  return fallback;
};

export const buildQuery = (params: Record<string, unknown>): Record<string, unknown> => {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => {
      if (value === undefined || value === null || value === '') return false;
      if (Array.isArray(value) && value.length === 0) return false;
      return true;
    }),
  );
};
