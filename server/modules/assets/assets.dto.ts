import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ACCOUNT_ACTIONS,
  ARCHIVE_STATUSES,
  AUDIT_ACTIONS,
  CORE_CATEGORIES,
  KNOWLEDGE_CATEGORIES,
  VISIBILITIES,
} from '@shared/api.interface';
import type {
  CreateAccountEventRequest,
  CreateArchiveRequest,
  CreateCoreDocRequest,
  CreateKnowledgeRequest,
  CreateTransferRequest,
  UpdateArchiveRequest,
  UpdateSettingsRequest,
} from '@shared/api.interface';

interface TransformParams {
  obj: Record<string, unknown>;
  key: string;
  value: unknown;
}

const trimToUndefined = ({ obj, key, value }: TransformParams): unknown =>
  obj[key] === '' ? undefined : value;

export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

// ============================== 归档 ==============================

export class ArchiveListQueryDto extends PageQueryDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(ARCHIVE_STATUSES)
  status?: 'draft' | 'archived';

  @IsOptional()
  @Transform(trimToUndefined)
  @IsUUID()
  projectId?: string;
}

export class CreateArchiveDto implements CreateArchiveRequest {
  @IsUUID()
  @MaxLength(64)
  projectId!: string;

  @IsString()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  conclusion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  maturity?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  resultVersion?: string;

  @IsOptional()
  @IsString()
  unresolved?: string;

  @IsOptional()
  @IsString()
  closedAt?: string | null;

  @IsOptional()
  @IsString()
  reportNote?: string;

  @IsOptional()
  @IsIn(ARCHIVE_STATUSES)
  status?: 'draft' | 'archived';

  @IsOptional()
  @IsString()
  @MaxLength(40)
  archiveCategory?: string;

  @IsOptional()
  @IsString()
  ipInfo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  commercialStatus?: string;
}

export class UpdateArchiveDto implements UpdateArchiveRequest {
  @IsOptional()
  @IsUUID()
  @MaxLength(64)
  projectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  conclusion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  maturity?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  resultVersion?: string;

  @IsOptional()
  @IsString()
  unresolved?: string;

  @IsOptional()
  @IsString()
  closedAt?: string | null;

  @IsOptional()
  @IsString()
  reportNote?: string;

  @IsOptional()
  @IsIn(ARCHIVE_STATUSES)
  status?: 'draft' | 'archived';

  @IsOptional()
  @IsString()
  @MaxLength(40)
  archiveCategory?: string;

  @IsOptional()
  @IsString()
  ipInfo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  commercialStatus?: string;
}

// ============================== 核心资料 ==============================

export class CoreDocListQueryDto extends PageQueryDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(CORE_CATEGORIES)
  category?: 'formula' | 'process' | 'other';
}

export class AccessLogQueryDto extends PageQueryDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsUUID()
  docId?: string;
}

export class CreateCoreDocDto implements CreateCoreDocRequest {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsUUID()
  projectId?: string | null;

  @IsIn(CORE_CATEGORIES)
  category!: 'formula' | 'process' | 'other';

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsIn(VISIBILITIES)
  visibility?: 'core_team' | 'department' | 'management' | 'all';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedUserIds?: string[];

  @IsOptional()
  @IsString()
  fileNote?: string;
}

export class UpdateCoreDocDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string | null;

  @IsOptional()
  @IsIn(CORE_CATEGORIES)
  category?: 'formula' | 'process' | 'other';

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsIn(VISIBILITIES)
  visibility?: 'core_team' | 'department' | 'management' | 'all';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedUserIds?: string[];

  @IsOptional()
  @IsString()
  fileNote?: string;
}

// ============================== 生产移交 ==============================

export class TransferListQueryDto extends PageQueryDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  keyword?: string;
}

export class CreateTransferDto implements CreateTransferRequest {
  @IsUUID()
  @MaxLength(64)
  projectId!: string;

  @IsString()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  solutionVersion?: string;

  @IsOptional()
  @IsString()
  scope?: string;

  @IsOptional()
  @IsString()
  process?: string;

  @IsOptional()
  @IsString()
  materialRequirement?: string;

  @IsOptional()
  @IsString()
  inspectionRequirement?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  actualStatus?: string;

  @IsOptional()
  @IsString()
  transferredAt?: string | null;

  @IsOptional()
  @IsString()
  fileNote?: string;
}

export class UpdateTransferDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  solutionVersion?: string;

  @IsOptional()
  @IsString()
  scope?: string;

  @IsOptional()
  @IsString()
  process?: string;

  @IsOptional()
  @IsString()
  materialRequirement?: string;

  @IsOptional()
  @IsString()
  inspectionRequirement?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  actualStatus?: string;

  @IsOptional()
  @IsString()
  transferredAt?: string | null;

  @IsOptional()
  @IsString()
  fileNote?: string;
}

// ============================== 知识资产 ==============================

export class KnowledgeListQueryDto extends PageQueryDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(KNOWLEDGE_CATEGORIES)
  category?: 'document' | 'experiment' | 'failure' | 'patent' | 'case';

  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  tag?: string;
}

export class CreateKnowledgeDto implements CreateKnowledgeRequest {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsIn(KNOWLEDGE_CATEGORIES)
  category!: 'document' | 'experiment' | 'failure' | 'patent' | 'case';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsUUID()
  sourceProjectId?: string | null;

  @IsOptional()
  @IsIn(VISIBILITIES)
  visibility?: 'core_team' | 'department' | 'management' | 'all';
}

export class UpdateKnowledgeDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsIn(KNOWLEDGE_CATEGORIES)
  category?: 'document' | 'experiment' | 'failure' | 'patent' | 'case';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsUUID()
  sourceProjectId?: string | null;

  @IsOptional()
  @IsIn(VISIBILITIES)
  visibility?: 'core_team' | 'department' | 'management' | 'all';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  version?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  status?: string;
}

// ============================== 操作审计 / 账号事件 ==============================

export class AuditLogQueryDto extends PageQueryDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  objectType?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(AUDIT_ACTIONS)
  action?: 'create' | 'update' | 'submit' | 'archive' | 'delete' | 'view' | 'download';

  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;
}

export class CreateAccountEventDto implements CreateAccountEventRequest {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  targetUserId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  targetUserName?: string;

  @IsIn(ACCOUNT_ACTIONS)
  action!: 'enable' | 'disable' | 'transfer' | 'handover' | 'offboard' | 'login';

  @IsOptional()
  @IsString()
  detail?: string;
}

// ============================== 系统配置 ==============================

export class UpdateSettingsDto implements UpdateSettingsRequest {
  @IsOptional()
  @IsString()
  launchDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  organizationName?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  departments?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  coreTeamUserIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  numberingRule?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3650)
  reminderStaleDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3650)
  reminderPendingDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  backupPolicy?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  backupRpo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  backupRto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  retentionPolicy?: string;
}
