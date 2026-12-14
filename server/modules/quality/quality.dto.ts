/* 验证 / 标准 / 中试 / 检测 / 试用 / 附件 —— 请求 DTO */

import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  FILE_CATEGORIES,
  FILE_STATUSES,
  QUALIFIED_RESULTS,
  STANDARD_STATUSES,
  type BatchFileUpdateRequest,
  type CreateApplicationRequest,
  type CreateFileRequest,
  type CreateInspectionRequest,
  type CreatePilotRequest,
  type CreateStandardRequest,
  type CreateValidationRequest,
  type FileListQuery,
  type QualityListQuery,
  type UpdateFileRequest,
} from '@shared/api.interface';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = (): PropertyDecorator =>
  Transform(({ obj, key, value }) => (obj[key] === '' ? undefined : value));

// ============================== 查询 ==============================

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

export class ValidationListQueryDto extends PageQueryDto implements QualityListQuery {
  @IsOptional()
  @optionalText()
  @IsString()
  projectId?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  keyword?: string;

  @IsOptional()
  @optionalText()
  @IsIn(QUALIFIED_RESULTS)
  status?: 'qualified' | 'unqualified' | 'pending' | 'unknown';
}

export class StandardListQueryDto extends PageQueryDto {
  @IsOptional()
  @optionalText()
  @IsString()
  keyword?: string;

  @IsOptional()
  @optionalText()
  @IsIn(STANDARD_STATUSES)
  status?: 'valid' | 'expiring' | 'expired' | 'draft';
}

export class PilotListQueryDto extends PageQueryDto implements QualityListQuery {
  @IsOptional()
  @optionalText()
  @IsString()
  projectId?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  keyword?: string;
}

export class InspectionListQueryDto extends PageQueryDto implements QualityListQuery {
  @IsOptional()
  @optionalText()
  @IsString()
  projectId?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  keyword?: string;

  @IsOptional()
  @optionalText()
  @IsIn(QUALIFIED_RESULTS)
  status?: 'qualified' | 'unqualified' | 'pending' | 'unknown';
}

export class ApplicationListQueryDto extends PageQueryDto implements QualityListQuery {
  @IsOptional()
  @optionalText()
  @IsString()
  projectId?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  keyword?: string;
}

export class FileListQueryDto extends PageQueryDto implements FileListQuery {
  @IsOptional()
  @optionalText()
  @IsString()
  projectId?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  ownerType?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  ownerId?: string;

  @IsOptional()
  @optionalText()
  @IsIn(FILE_CATEGORIES)
  category?:
    | 'experiment'
    | 'formula'
    | 'process'
    | 'material'
    | 'performance'
    | 'pilot'
    | 'inspection'
    | 'application'
    | 'archive'
    | 'other';

  @IsOptional()
  @optionalText()
  @IsString()
  keyword?: string;
}

// ============================== 内部验证 ==============================

export class CreateValidationDto implements CreateValidationRequest {
  @IsString()
  @IsNotEmpty()
  projectId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sampleCode?: string;

  @IsOptional()
  @IsString()
  plan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  method?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  equipment?: string;

  @IsOptional()
  @IsString()
  testerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  testerName?: string | null;

  @IsString()
  @Matches(DATE_ONLY, { message: '验证日期格式应为 YYYY-MM-DD' })
  testedAt!: string;

  @IsOptional()
  @IsString()
  standardId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  standardLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  targetValue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  measuredValue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  unit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  uncertainty?: string;

  @IsOptional()
  @IsString()
  anomaly?: string;

  @IsOptional()
  @IsIn(QUALIFIED_RESULTS)
  qualified?: 'qualified' | 'unqualified' | 'pending' | 'unknown';

  @IsOptional()
  @IsString()
  fileNote?: string;
}

export class UpdateValidationDto implements Partial<CreateValidationRequest> {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sampleCode?: string;

  @IsOptional()
  @IsString()
  plan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  method?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  equipment?: string;

  @IsOptional()
  @IsString()
  testerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  testerName?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY, { message: '验证日期格式应为 YYYY-MM-DD' })
  testedAt?: string;

  @IsOptional()
  @IsString()
  standardId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  standardLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  targetValue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  measuredValue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  unit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  uncertainty?: string;

  @IsOptional()
  @IsString()
  anomaly?: string;

  @IsOptional()
  @IsIn(QUALIFIED_RESULTS)
  qualified?: 'qualified' | 'unqualified' | 'pending' | 'unknown';

  @IsOptional()
  @IsString()
  fileNote?: string;
}

// ============================== 标准资料 ==============================

export class CreateStandardDto implements CreateStandardRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  code!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  version?: string;

  @IsOptional()
  @IsString()
  scope?: string;

  @IsOptional()
  @IsIn(STANDARD_STATUSES)
  status?: 'valid' | 'expiring' | 'expired' | 'draft';

  @IsOptional()
  @IsString()
  methods?: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  projectIds?: string[];

  @IsOptional()
  @IsString()
  changeNote?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '生效日期格式应为 YYYY-MM-DD' })
  effectiveAt?: string | null;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '失效日期格式应为 YYYY-MM-DD' })
  expireAt?: string | null;
}

export class UpdateStandardDto implements Partial<CreateStandardRequest> {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  version?: string;

  @IsOptional()
  @IsString()
  scope?: string;

  @IsOptional()
  @IsIn(STANDARD_STATUSES)
  status?: 'valid' | 'expiring' | 'expired' | 'draft';

  @IsOptional()
  @IsString()
  methods?: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  projectIds?: string[];

  @IsOptional()
  @IsString()
  changeNote?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '生效日期格式应为 YYYY-MM-DD' })
  effectiveAt?: string | null;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '失效日期格式应为 YYYY-MM-DD' })
  expireAt?: string | null;
}

// ============================== 中试 ==============================

export class CreatePilotDto implements CreatePilotRequest {
  @IsString()
  @IsNotEmpty()
  projectId!: string;

  @IsString()
  @Matches(DATE_ONLY, { message: '中试日期格式应为 YYYY-MM-DD' })
  pilotDate!: string;

  @IsOptional()
  @IsString()
  participants?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  solutionVersion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  scale?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  equipment?: string;

  @IsOptional()
  @IsString()
  keyProcess?: string;

  @IsOptional()
  @IsString()
  criteria?: string;

  @IsOptional()
  @IsString()
  processRecord?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  outputBatch?: string;

  @IsOptional()
  @IsString()
  anomaly?: string;

  @IsOptional()
  @IsString()
  corrective?: string;

  @IsOptional()
  @IsString()
  performanceResult?: string;

  @IsOptional()
  @IsString()
  labComparison?: string;

  @IsOptional()
  @IsString()
  reportNote?: string;
}

export class UpdatePilotDto implements Partial<CreatePilotRequest> {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY, { message: '中试日期格式应为 YYYY-MM-DD' })
  pilotDate?: string;

  @IsOptional()
  @IsString()
  participants?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  solutionVersion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  scale?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  equipment?: string;

  @IsOptional()
  @IsString()
  keyProcess?: string;

  @IsOptional()
  @IsString()
  criteria?: string;

  @IsOptional()
  @IsString()
  processRecord?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  outputBatch?: string;

  @IsOptional()
  @IsString()
  anomaly?: string;

  @IsOptional()
  @IsString()
  corrective?: string;

  @IsOptional()
  @IsString()
  performanceResult?: string;

  @IsOptional()
  @IsString()
  labComparison?: string;

  @IsOptional()
  @IsString()
  reportNote?: string;
}

// ============================== 第三方检测 ==============================

export class CreateInspectionDto implements CreateInspectionRequest {
  @IsString()
  @IsNotEmpty()
  projectId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sampleCode?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  agency!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  agencyQualification?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '送检日期格式应为 YYYY-MM-DD' })
  sentAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  standard?: string;

  @IsOptional()
  @IsString()
  requirement?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '预计完成日期格式应为 YYYY-MM-DD' })
  expectedAt?: string | null;

  @IsOptional()
  @IsString()
  fee?: string;

  @IsOptional()
  @IsString()
  handlerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  handlerName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  reportNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  issuer?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '报告日期格式应为 YYYY-MM-DD' })
  reportDate?: string | null;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  @Type(() => Object)
  reportValues?: {
    name: string;
    unit?: string;
    value: string;
    conclusion?: string;
  }[];

  @IsOptional()
  @IsIn(QUALIFIED_RESULTS)
  conclusion?: 'qualified' | 'unqualified' | 'pending' | 'unknown';

  @IsOptional()
  @IsString()
  rectification?: string;

  @IsOptional()
  @IsString()
  reinspectionOf?: string | null;

  @IsOptional()
  @IsString()
  reportNote?: string;
}

export class UpdateInspectionDto implements Partial<CreateInspectionRequest> {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sampleCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  agency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  agencyQualification?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '送检日期格式应为 YYYY-MM-DD' })
  sentAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  standard?: string;

  @IsOptional()
  @IsString()
  requirement?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '预计完成日期格式应为 YYYY-MM-DD' })
  expectedAt?: string | null;

  @IsOptional()
  @IsString()
  fee?: string;

  @IsOptional()
  @IsString()
  handlerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  handlerName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  reportNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  issuer?: string;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '报告日期格式应为 YYYY-MM-DD' })
  reportDate?: string | null;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  @Type(() => Object)
  reportValues?: {
    name: string;
    unit?: string;
    value: string;
    conclusion?: string;
  }[];

  @IsOptional()
  @IsIn(QUALIFIED_RESULTS)
  conclusion?: 'qualified' | 'unqualified' | 'pending' | 'unknown';

  @IsOptional()
  @IsString()
  rectification?: string;

  @IsOptional()
  @IsString()
  reinspectionOf?: string | null;

  @IsOptional()
  @IsString()
  reportNote?: string;
}

// ============================== 客户试用 / 应用 ==============================

export class CreateApplicationDto implements CreateApplicationRequest {
  @IsString()
  @IsNotEmpty()
  projectId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  customer!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  site?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  product?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sampleCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  solutionVersion?: string;

  @IsOptional()
  @IsString()
  conditions?: string;

  @IsString()
  @Matches(DATE_ONLY, { message: '应用日期格式应为 YYYY-MM-DD' })
  appliedAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  method?: string;

  @IsOptional()
  @IsString()
  handlerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  handlerName?: string | null;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '回访日期格式应为 YYYY-MM-DD' })
  followUpAt?: string | null;

  @IsOptional()
  @IsString()
  evidenceNote?: string;

  @IsOptional()
  @IsString()
  customerFeedback?: string;

  @IsOptional()
  @IsString()
  effectTracking?: string;

  @IsOptional()
  @IsBoolean()
  isCase?: boolean;

  @IsOptional()
  @IsString()
  caseSummary?: string;
}

export class UpdateApplicationDto implements Partial<CreateApplicationRequest> {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  customer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  site?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  product?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sampleCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  solutionVersion?: string;

  @IsOptional()
  @IsString()
  conditions?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY, { message: '应用日期格式应为 YYYY-MM-DD' })
  appliedAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  method?: string;

  @IsOptional()
  @IsString()
  handlerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  handlerName?: string | null;

  @IsOptional()
  @optionalText()
  @IsString()
  @Matches(DATE_ONLY, { message: '回访日期格式应为 YYYY-MM-DD' })
  followUpAt?: string | null;

  @IsOptional()
  @IsString()
  evidenceNote?: string;

  @IsOptional()
  @IsString()
  customerFeedback?: string;

  @IsOptional()
  @IsString()
  effectTracking?: string;

  @IsOptional()
  @IsBoolean()
  isCase?: boolean;

  @IsOptional()
  @IsString()
  caseSummary?: string;
}

// ============================== 附件 ==============================

export class CreateFileDto implements CreateFileRequest {
  @IsOptional()
  @IsString()
  projectId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  ownerType!: string;

  @IsOptional()
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  ownerLabel?: string;

  @IsIn(FILE_CATEGORIES)
  category!:
    | 'experiment'
    | 'formula'
    | 'process'
    | 'material'
    | 'performance'
    | 'pilot'
    | 'inspection'
    | 'application'
    | 'archive'
    | 'other';

  @IsOptional()
  @IsString()
  @MaxLength(30)
  stage?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  size!: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  ext?: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  bucketId?: string;

  @IsOptional()
  @IsString()
  filePath?: string;

  @IsOptional()
  @IsIn(FILE_STATUSES)
  fileStatus?: 'provided' | 'pending' | 'missing' | 'not_formed' | 'na';

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  actualDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  period?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  checksum?: string;
}

export class UpdateFileDto implements UpdateFileRequest {
  @IsOptional()
  @IsIn(FILE_CATEGORIES)
  category?:
    | 'experiment'
    | 'formula'
    | 'process'
    | 'material'
    | 'performance'
    | 'pilot'
    | 'inspection'
    | 'application'
    | 'archive'
    | 'other';

  @IsOptional()
  @IsString()
  @MaxLength(30)
  stage?: string | null;

  @IsOptional()
  @IsIn(FILE_STATUSES)
  fileStatus?: 'provided' | 'pending' | 'missing' | 'not_formed' | 'na';

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  actualDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  period?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  source?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  ownerLabel?: string;
}

export class BatchFileUpdateDto implements BatchFileUpdateRequest {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  fileIds!: string[];

  @IsOptional()
  @IsIn(FILE_CATEGORIES)
  category?:
    | 'experiment'
    | 'formula'
    | 'process'
    | 'material'
    | 'performance'
    | 'pilot'
    | 'inspection'
    | 'application'
    | 'archive'
    | 'other';

  @IsOptional()
  @IsString()
  @MaxLength(30)
  stage?: string | null;

  @IsOptional()
  @IsIn(FILE_STATUSES)
  fileStatus?: 'provided' | 'pending' | 'missing' | 'not_formed' | 'na';

  @IsOptional()
  @IsString()
  note?: string;
}
