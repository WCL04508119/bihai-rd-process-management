import type { Request } from 'express';
import type { AppUserRole } from '@shared/api.interface';

export interface AppUserContext {
  id: string;
  username: string;
  displayName: string;
  role: AppUserRole;
}

export interface RequestWithAppUser extends Request {
  appUser?: AppUserContext;
  appToken?: string;
}

export const readAppUser = (req: Request): AppUserContext | null => {
  const scoped = req as RequestWithAppUser;
  return scoped.appUser ?? null;
};

export const readAppToken = (req: Request): string | null => {
  const scoped = req as RequestWithAppUser;
  return scoped.appToken ?? null;
};
