import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { AppauthService } from './appauth.service';
import type { RequestWithAppUser } from './appauth.types';

const BEARER_PATTERN = /^Bearer ([^\s]+)$/i;

@Injectable()
export class AppAuthGuard implements CanActivate {
  constructor(private readonly appauthService: AppauthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithAppUser>();
    const credential = req.headers['x-app-auth-token'];
    const match = typeof credential === 'string' ? BEARER_PATTERN.exec(credential) : null;
    if (!match) throw new UnauthorizedException('请先登录');
    const user = await this.appauthService.resolveByToken(match[1]);
    if (!user) throw new UnauthorizedException('登录已过期，请重新登录');
    req.appUser = user;
    req.appToken = match[1];
    return true;
  }
}

@Injectable()
export class AppAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<RequestWithAppUser>();
    const user = req.appUser;
    if (!user) throw new UnauthorizedException('请先登录');
    if (user.role !== 'admin') throw new ForbiddenException('仅系统管理员可执行该操作');
    return true;
  }
}
