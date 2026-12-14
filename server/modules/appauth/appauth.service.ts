import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { PG_DATABASE } from '@lark-apaas/fullstack-nestjs-core';
import { createHash, randomBytes } from 'node:crypto';
import { and, asc, desc, eq, ilike, or } from 'drizzle-orm';
import { rdAppSessions, rdAppUsers } from '@server/database/schema';
import { toIsoString, writeAuditLog } from '@server/common/rd-audit';
import {
  isAppUserRole,
  isAppUserStatus,
  type AppUserOption,
  type AppUserRecord,
  type CreateAppUserRequest,
  type LoginResponse,
  type UpdateAppUserRequest,
} from '@shared/api.interface';
import type { AppUserContext } from './appauth.types';
import { hashPassword, verifyPassword } from './password.util';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_SESSION_PER_USER = 20;

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

type AppUserRow = typeof rdAppUsers.$inferSelect;

const mapUser = (row: AppUserRow): AppUserRecord => ({
  id: row.id,
  username: row.username,
  displayName: row.displayName,
  department: row.department ?? null,
  role: isAppUserRole(row.role) ? row.role : 'member',
  status: isAppUserStatus(row.status) ? row.status : 'active',
  mustChangePassword: row.mustChangePassword,
  lastLoginAt: toIsoString(row.lastLoginAt),
  createdAt: toIsoString(row.createdAt) ?? new Date().toISOString(),
});

@Injectable()
export class AppauthService {
  private readonly logger = new Logger(AppauthService.name);

  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  private async findRowById(id: string): Promise<AppUserRow | null> {
    const rows = await this.db.select().from(rdAppUsers).where(eq(rdAppUsers.id, id)).limit(1);
    return rows[0] ?? null;
  }

  private async findRowByUsername(username: string): Promise<AppUserRow | null> {
    const rows = await this.db
      .select()
      .from(rdAppUsers)
      .where(eq(rdAppUsers.username, username))
      .limit(1);
    return rows[0] ?? null;
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    const normalized = username.trim().toLowerCase();
    const row = await this.findRowByUsername(normalized);
    if (!row) throw new UnauthorizedException('账号或密码不正确');
    if (row.status !== 'active') throw new ForbiddenException('账号已停用，请联系管理员');
    if (!verifyPassword(password, row.passwordHash)) {
      throw new UnauthorizedException('账号或密码不正确');
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.db.insert(rdAppSessions).values({
      userId: row.id,
      tokenHash: sha256(token),
      expiresAt,
    });
    await this.db
      .update(rdAppUsers)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(rdAppUsers.id, row.id));
    await this.pruneSessions(row.id);

    return { token, user: mapUser(row) };
  }

  private async pruneSessions(userId: string): Promise<void> {
    const rows = await this.db
      .select({ id: rdAppSessions.id })
      .from(rdAppSessions)
      .where(eq(rdAppSessions.userId, userId))
      .orderBy(desc(rdAppSessions.createdAt));
    const stale = rows.slice(MAX_SESSION_PER_USER);
    for (const row of stale) {
      await this.db.delete(rdAppSessions).where(eq(rdAppSessions.id, row.id));
    }
  }

  async resolveByToken(token: string): Promise<AppUserContext | null> {
    const tokenHash = sha256(token);
    const rows = await this.db
      .select({ session: rdAppSessions, user: rdAppUsers })
      .from(rdAppSessions)
      .innerJoin(rdAppUsers, eq(rdAppUsers.id, rdAppSessions.userId))
      .where(eq(rdAppSessions.tokenHash, tokenHash))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    if (row.session.expiresAt.getTime() <= Date.now()) {
      await this.db.delete(rdAppSessions).where(eq(rdAppSessions.tokenHash, tokenHash));
      return null;
    }
    if (row.user.status !== 'active') return null;
    return {
      id: row.user.id,
      username: row.user.username,
      displayName: row.user.displayName,
      role: isAppUserRole(row.user.role) ? row.user.role : 'member',
    };
  }

  async logout(token: string | null): Promise<{ success: boolean }> {
    if (!token) return { success: true };
    await this.db.delete(rdAppSessions).where(eq(rdAppSessions.tokenHash, sha256(token)));
    return { success: true };
  }

  async me(userId: string): Promise<AppUserRecord> {
    const row = await this.findRowById(userId);
    if (!row) throw new NotFoundException('账号不存在');
    return mapUser(row);
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const row = await this.findRowById(userId);
    if (!row) throw new NotFoundException('账号不存在');
    if (!verifyPassword(oldPassword, row.passwordHash)) {
      throw new BadRequestException('原密码不正确');
    }
    if (oldPassword === newPassword) {
      throw new BadRequestException('新密码不能与原密码相同');
    }
    await this.db
      .update(rdAppUsers)
      .set({
        passwordHash: hashPassword(newPassword),
        mustChangePassword: false,
        passwordUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(rdAppUsers.id, userId));
    await writeAuditLog(this.db, {
      objectType: 'app_user',
      objectId: userId,
      objectLabel: row.username,
      action: 'update',
      fieldSummary: '密码变更',
      operatorId: userId,
      operatorName: row.displayName,
    });
  }

  async listUsers(keyword?: string): Promise<AppUserRecord[]> {
    const trimmed = keyword?.trim();
    const query = this.db.select().from(rdAppUsers);
    const rows = trimmed
      ? await query
          .where(
            or(
              ilike(rdAppUsers.displayName, `%${trimmed}%`),
              ilike(rdAppUsers.username, `%${trimmed}%`),
              ilike(rdAppUsers.department, `%${trimmed}%`),
            ),
          )
          .orderBy(asc(rdAppUsers.displayName))
      : await query.orderBy(asc(rdAppUsers.displayName));
    return rows.map(mapUser);
  }

  async listOptions(): Promise<AppUserOption[]> {
    const rows = await this.db
      .select({
        id: rdAppUsers.id,
        displayName: rdAppUsers.displayName,
        department: rdAppUsers.department,
      })
      .from(rdAppUsers)
      .where(eq(rdAppUsers.status, 'active'))
      .orderBy(asc(rdAppUsers.displayName));
    return rows.map((row) => ({
      id: row.id,
      displayName: row.displayName,
      department: row.department ?? null,
    }));
  }

  async createUser(
    dto: CreateAppUserRequest,
    operator: AppUserContext,
  ): Promise<AppUserRecord> {
    const username = dto.username.trim().toLowerCase();
    const existing = await this.findRowByUsername(username);
    if (existing) throw new ConflictException('登录名已存在');
    const rows = await this.db
      .insert(rdAppUsers)
      .values({
        username,
        passwordHash: hashPassword(dto.initialPassword),
        displayName: dto.displayName.trim(),
        department: dto.department?.trim() || null,
        role: dto.role,
        status: 'active',
        mustChangePassword: true,
        passwordUpdatedAt: new Date(),
      })
      .returning();
    const created = rows[0];
    if (!created) throw new ConflictException('账号创建失败，请重试');
    await writeAuditLog(this.db, {
      objectType: 'app_user',
      objectId: created.id,
      objectLabel: created.username,
      action: 'create',
      newValue: `${created.displayName}（${created.username}）`,
      operatorId: operator.id,
      operatorName: operator.displayName,
    });
    return mapUser(created);
  }

  async updateUser(
    id: string,
    dto: UpdateAppUserRequest,
    operator: AppUserContext,
  ): Promise<AppUserRecord> {
    const row = await this.findRowById(id);
    if (!row) throw new NotFoundException('账号不存在');
    if (row.id === operator.id && dto.status === 'disabled') {
      throw new BadRequestException('不能停用当前登录的账号');
    }
    if (row.id === operator.id && dto.role === 'member') {
      throw new BadRequestException('不能取消当前登录账号的管理员身份');
    }
    const patch: Partial<typeof rdAppUsers.$inferInsert> = { updatedAt: new Date() };
    if (dto.displayName !== undefined) patch.displayName = dto.displayName.trim();
    if (dto.department !== undefined) patch.department = dto.department?.trim() || null;
    if (dto.role !== undefined) patch.role = dto.role;
    if (dto.status !== undefined) patch.status = dto.status;
    const rows = await this.db.update(rdAppUsers).set(patch).where(eq(rdAppUsers.id, id)).returning();
    const updated = rows[0];
    if (!updated) throw new NotFoundException('账号不存在');
    if (dto.status === 'disabled') {
      await this.db.delete(rdAppSessions).where(eq(rdAppSessions.userId, id));
    }
    await writeAuditLog(this.db, {
      objectType: 'app_user',
      objectId: id,
      objectLabel: updated.username,
      action: 'update',
      oldValue: `${row.displayName}/${row.role}/${row.status}`,
      newValue: `${updated.displayName}/${updated.role}/${updated.status}`,
      operatorId: operator.id,
      operatorName: operator.displayName,
    });
    return mapUser(updated);
  }

  async resetPassword(
    id: string,
    newPassword: string,
    operator: AppUserContext,
  ): Promise<{ success: boolean }> {
    const row = await this.findRowById(id);
    if (!row) throw new NotFoundException('账号不存在');
    await this.db
      .update(rdAppUsers)
      .set({
        passwordHash: hashPassword(newPassword),
        mustChangePassword: true,
        passwordUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(rdAppUsers.id, id));
    await this.db.delete(rdAppSessions).where(eq(rdAppSessions.userId, id));
    await writeAuditLog(this.db, {
      objectType: 'app_user',
      objectId: id,
      objectLabel: row.username,
      action: 'update',
      fieldSummary: '管理员重置密码',
      operatorId: operator.id,
      operatorName: operator.displayName,
    });
    this.logger.log(`reset password for ${row.username} by ${operator.username}`);
    return { success: true };
  }

  async countAdmins(): Promise<number> {
    const rows = await this.db
      .select({ id: rdAppUsers.id })
      .from(rdAppUsers)
      .where(and(eq(rdAppUsers.role, 'admin'), eq(rdAppUsers.status, 'active')));
    return rows.length;
  }
}
