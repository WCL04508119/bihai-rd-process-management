import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AppUserOption, AppUserRecord, LoginResponse } from '@shared/api.interface';
import { AppauthService } from './appauth.service';
import { AppAdminGuard, AppAuthGuard } from './app-auth.guard';
import { readAppToken, readAppUser } from './appauth.types';
import {
  ChangePasswordDto,
  CreateAppUserDto,
  LoginDto,
  ResetPasswordDto,
  UpdateAppUserDto,
  UserListQueryDto,
} from './appauth.dto';

@Controller('api/app-auth')
export class AppauthController {
  constructor(private readonly appauthService: AppauthService) {}

  @Post('login')
  login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.appauthService.login(dto.username, dto.password);
  }

  @Get('me')
  @UseGuards(AppAuthGuard)
  me(@Req() req: Request): Promise<AppUserRecord> {
    const user = readAppUser(req);
    return this.appauthService.me(user?.id ?? '');
  }

  @Post('logout')
  @UseGuards(AppAuthGuard)
  logout(@Req() req: Request): Promise<{ success: boolean }> {
    return this.appauthService.logout(readAppToken(req));
  }

  @Post('change-password')
  @UseGuards(AppAuthGuard)
  async changePassword(
    @Req() req: Request,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ success: boolean }> {
    const user = readAppUser(req);
    await this.appauthService.changePassword(user?.id ?? '', dto.oldPassword, dto.newPassword);
    return { success: true };
  }

  @Get('options')
  @UseGuards(AppAuthGuard)
  options(): Promise<AppUserOption[]> {
    return this.appauthService.listOptions();
  }

  @Get('users')
  @UseGuards(AppAuthGuard, AppAdminGuard)
  listUsers(@Query() query: UserListQueryDto): Promise<AppUserRecord[]> {
    return this.appauthService.listUsers(query.keyword);
  }

  @Post('users')
  @UseGuards(AppAuthGuard, AppAdminGuard)
  createUser(@Req() req: Request, @Body() dto: CreateAppUserDto): Promise<AppUserRecord> {
    const actor = readAppUser(req);
    return this.appauthService.createUser(
      {
        username: dto.username,
        displayName: dto.displayName,
        department: dto.department ?? null,
        role: dto.role,
        initialPassword: dto.initialPassword,
      },
      actor ?? { id: '', username: '', displayName: '', role: 'admin' },
    );
  }

  @Patch('users/:id')
  @UseGuards(AppAuthGuard, AppAdminGuard)
  updateUser(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAppUserDto,
  ): Promise<AppUserRecord> {
    const actor = readAppUser(req);
    return this.appauthService.updateUser(
      id,
      {
        displayName: dto.displayName,
        department: dto.department,
        role: dto.role,
        status: dto.status,
      },
      actor ?? { id: '', username: '', displayName: '', role: 'admin' },
    );
  }

  @Post('users/:id/reset-password')
  @UseGuards(AppAuthGuard, AppAdminGuard)
  resetPassword(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ResetPasswordDto,
  ): Promise<{ success: boolean }> {
    const actor = readAppUser(req);
    return this.appauthService.resetPassword(
      id,
      dto.newPassword,
      actor ?? { id: '', username: '', displayName: '', role: 'admin' },
    );
  }
}
