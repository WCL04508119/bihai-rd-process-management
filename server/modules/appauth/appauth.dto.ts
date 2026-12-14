import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import {
  APP_USER_ROLES,
  APP_USER_STATUSES,
  type ChangePasswordRequest,
  type CreateAppUserRequest,
  type LoginRequest,
  type ResetPasswordRequest,
  type UpdateAppUserRequest,
} from '@shared/api.interface';

export class LoginDto implements LoginRequest {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  username!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class ChangePasswordDto implements ChangePasswordRequest {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  oldPassword!: string;

  @IsString()
  @MinLength(3, { message: '新密码至少 3 位' })
  @MaxLength(64)
  newPassword!: string;
}

export class CreateAppUserDto implements CreateAppUserRequest {
  @IsString()
  @Matches(/^[a-zA-Z0-9_]{3,32}$/, { message: '登录名需为 3-32 位字母、数字或下划线' })
  username!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  displayName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  department?: string | null;

  @IsString()
  @IsIn(APP_USER_ROLES)
  role!: 'admin' | 'member';

  @IsString()
  @MinLength(3, { message: '初始密码至少 3 位' })
  @MaxLength(64)
  initialPassword!: string;
}

export class UpdateAppUserDto implements UpdateAppUserRequest {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  department?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(APP_USER_ROLES)
  role?: 'admin' | 'member';

  @IsOptional()
  @IsString()
  @IsIn(APP_USER_STATUSES)
  status?: 'active' | 'disabled';
}

export class ResetPasswordDto implements ResetPasswordRequest {
  @IsString()
  @MinLength(3, { message: '新密码至少 3 位' })
  @MaxLength(64)
  newPassword!: string;
}

export class UserListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  keyword?: string;
}
