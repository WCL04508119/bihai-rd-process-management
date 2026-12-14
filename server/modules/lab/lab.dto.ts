import { Transform, Type } from 'class-transformer';
import type { TransformFnParams } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import {
  EXPERIMENT_DATA_SOURCES,
  EXPERIMENT_STATUSES,
  PROJECT_DOMAINS,
  PROJECT_STAGES,
  SAMPLE_EVENT_TYPES,
  SAMPLE_STATUSES,
  TARGET_RESULTS,
  TEMPLATE_CATEGORIES,
} from '@shared/api.interface';
import type {
  CreateExperimentRequest,
  CreateMaterialRequest,
  CreateSampleEventRequest,
  CreateSampleRequest,
  CreateSolutionRequest,
  CreateTemplateRequest,
  ExperimentMetricField,
  TemplateField,
} from '@shared/api.interface';

const stripEmpty = ({ obj, key, value }: TransformFnParams): unknown =>
  obj[key] === '' ? undefined : value;

// ============================== 查询 DTO ==============================

export class ExperimentListQueryDto {
  @IsOptional() @Transform(stripEmpty) @IsString()
  keyword?: string;

  @IsOptional() @Transform(stripEmpty) @IsUUID()
  projectId?: string;

  @IsOptional() @Transform(stripEmpty) @IsIn(EXPERIMENT_STATUSES)
  status?: 'draft' | 'submitted';

  @IsOptional() @Transform(stripEmpty) @IsIn(PROJECT_STAGES)
  stage?: 'initiation' | 'experiment' | 'validation' | 'pilot' | 'inspection' | 'trial' | 'closed';

  @IsOptional() @Transform(stripEmpty) @IsString()
  experimenterId?: string;

  @IsOptional() @Transform(stripEmpty) @IsString()
  from?: string;

  @IsOptional() @Transform(stripEmpty) @IsString()
  to?: string;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1) @Max(100)
  pageSize?: number;
}

export class ExperimentTrendQueryDto {
  @IsUUID()
  projectId!: string;

  @IsString() @IsNotEmpty()
  metricKey!: string;
}

export class ExperimentDiffQueryDto {
  @IsUUID()
  againstId!: string;
}

export class TemplateListQueryDto {
  @IsOptional() @Transform(stripEmpty) @IsIn(TEMPLATE_CATEGORIES)
  category?: 'experiment' | 'coating' | 'anticorrosion' | 'validation';

  @IsOptional() @Transform(stripEmpty) @IsIn(PROJECT_DOMAINS)
  domain?: 'coating' | 'anticorrosion' | 'other';

  @IsOptional() @Transform(stripEmpty) @IsIn(['active', 'archived'])
  status?: 'active' | 'archived';
}

export class SolutionListQueryDto {
  @IsOptional() @Transform(stripEmpty) @IsUUID()
  projectId?: string;

  @IsOptional() @Transform(stripEmpty) @IsString()
  keyword?: string;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1) @Max(100)
  pageSize?: number;
}

export class MaterialListQueryDto {
  @IsOptional() @Transform(stripEmpty) @IsUUID()
  projectId?: string;

  @IsOptional() @Transform(stripEmpty) @IsString()
  keyword?: string;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1) @Max(100)
  pageSize?: number;
}

export class SampleListQueryDto {
  @IsOptional() @Transform(stripEmpty) @IsUUID()
  projectId?: string;

  @IsOptional() @Transform(stripEmpty) @IsString()
  keyword?: string;

  @IsOptional() @Transform(stripEmpty) @IsIn(SAMPLE_STATUSES)
  status?: 'produced' | 'sent' | 'received' | 'stored' | 'disposed';

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @IsOptional() @Transform(stripEmpty) @Type(() => Number) @IsInt() @Min(1) @Max(100)
  pageSize?: number;
}

// ============================== 实验 ==============================

export class CreateExperimentDto implements CreateExperimentRequest {
  @IsUUID()
  projectId!: string;

  @IsString() @IsNotEmpty()
  title!: string;

  @IsIn(PROJECT_STAGES)
  stage!: 'initiation' | 'experiment' | 'validation' | 'pilot' | 'inspection' | 'trial' | 'closed';

  @IsOptional() @IsUUID()
  templateId?: string | null;

  @IsOptional() @IsString()
  templateName?: string | null;

  @IsOptional() @IsInt()
  templateVersion?: number | null;

  @IsOptional() @IsArray() @IsObject({ each: true }) @Type(() => Object)
  templateFields?: ExperimentMetricField[] | null;

  @IsOptional() @IsString()
  experimenterId?: string | null;

  @IsOptional() @IsString()
  experimenterName?: string | null;

  @IsString() @IsNotEmpty()
  occurredAt!: string;

  @IsOptional() @IsString()
  location?: string;

  @IsOptional() @IsString()
  purpose?: string;

  @IsOptional() @IsString()
  plannedSteps?: string;

  @IsOptional() @IsString()
  environment?: string;

  @IsOptional() @IsString()
  equipment?: string;

  @IsOptional() @IsArray() @IsString({ each: true })
  sampleCodes?: string[];

  @IsOptional() @IsString()
  batchNo?: string;

  @IsOptional() @IsUUID()
  solutionId?: string | null;

  @IsOptional() @IsString()
  solutionVersion?: string;

  @IsOptional() @IsString()
  materialBatch?: string;

  @IsOptional() @IsIn(EXPERIMENT_DATA_SOURCES)
  dataSource?: 'raw' | 'manual' | 'calculated' | 'report';

  @IsOptional() @IsString()
  observations?: string;

  @IsOptional() @IsString()
  calculated?: string;

  @IsOptional() @IsString()
  conclusion?: string;

  @IsOptional() @IsIn(TARGET_RESULTS)
  reachedTarget?: 'achieved' | 'partial' | 'failed' | 'unknown';

  @IsOptional() @IsString()
  failureReason?: string;

  @IsOptional() @IsString()
  anomaly?: string;

  @IsOptional() @IsString()
  improvement?: string;

  @IsOptional() @IsUUID()
  parentExperimentId?: string | null;

  @IsOptional() @IsBoolean()
  submitNow?: boolean;
}

export class UpdateExperimentDto {
  @IsOptional() @IsString() @IsNotEmpty()
  title?: string;

  @IsOptional() @IsIn(PROJECT_STAGES)
  stage?: 'initiation' | 'experiment' | 'validation' | 'pilot' | 'inspection' | 'trial' | 'closed';

  @IsOptional() @IsUUID()
  templateId?: string | null;

  @IsOptional() @IsString()
  templateName?: string | null;

  @IsOptional() @IsInt()
  templateVersion?: number | null;

  @IsOptional() @IsArray() @IsObject({ each: true }) @Type(() => Object)
  templateFields?: ExperimentMetricField[] | null;

  @IsOptional() @IsString()
  experimenterId?: string | null;

  @IsOptional() @IsString()
  experimenterName?: string | null;

  @IsOptional() @IsString()
  occurredAt?: string;

  @IsOptional() @IsString()
  location?: string | null;

  @IsOptional() @IsString()
  purpose?: string | null;

  @IsOptional() @IsString()
  plannedSteps?: string | null;

  @IsOptional() @IsString()
  environment?: string | null;

  @IsOptional() @IsString()
  equipment?: string | null;

  @IsOptional() @IsArray() @IsString({ each: true })
  sampleCodes?: string[];

  @IsOptional() @IsString()
  batchNo?: string | null;

  @IsOptional() @IsUUID()
  solutionId?: string | null;

  @IsOptional() @IsString()
  solutionVersion?: string | null;

  @IsOptional() @IsString()
  materialBatch?: string | null;

  @IsOptional() @IsIn(EXPERIMENT_DATA_SOURCES)
  dataSource?: 'raw' | 'manual' | 'calculated' | 'report';

  @IsOptional() @IsString()
  observations?: string | null;

  @IsOptional() @IsString()
  calculated?: string | null;

  @IsOptional() @IsString()
  conclusion?: string | null;

  @IsOptional() @IsIn(TARGET_RESULTS)
  reachedTarget?: 'achieved' | 'partial' | 'failed' | 'unknown';

  @IsOptional() @IsString()
  failureReason?: string | null;

  @IsOptional() @IsString()
  anomaly?: string | null;

  @IsOptional() @IsString()
  improvement?: string | null;

  @IsOptional() @IsString()
  changeReason?: string;
}

// ============================== 模板 ==============================

export class CreateTemplateDto implements CreateTemplateRequest {
  @IsOptional() @IsString()
  code?: string;

  @IsString() @IsNotEmpty()
  name!: string;

  @IsIn(PROJECT_DOMAINS)
  domain!: 'coating' | 'anticorrosion' | 'other';

  @IsIn(TEMPLATE_CATEGORIES)
  category!: 'experiment' | 'coating' | 'anticorrosion' | 'validation';

  @IsOptional() @IsString()
  description?: string;

  @IsArray() @IsObject({ each: true }) @Type(() => Object)
  fields!: TemplateField[];
}

export class UpdateTemplateDto {
  @IsOptional() @IsString() @IsNotEmpty()
  name?: string;

  @IsOptional() @IsIn(PROJECT_DOMAINS)
  domain?: 'coating' | 'anticorrosion' | 'other';

  @IsOptional() @IsIn(TEMPLATE_CATEGORIES)
  category?: 'experiment' | 'coating' | 'anticorrosion' | 'validation';

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsArray() @IsObject({ each: true }) @Type(() => Object)
  fields?: TemplateField[];

  @IsOptional() @IsIn(['active', 'archived'])
  status?: 'active' | 'archived';
}

// ============================== 技术方案 ==============================

export class CreateSolutionDto implements CreateSolutionRequest {
  @IsUUID()
  projectId!: string;

  @IsIn(PROJECT_DOMAINS)
  domain!: 'coating' | 'anticorrosion' | 'other';

  @IsString() @IsNotEmpty()
  name!: string;

  @IsOptional() @IsString()
  content?: string;

  @IsOptional() @IsString()
  changeItems?: string;

  @IsOptional() @IsString()
  changeReason?: string;

  @IsOptional() @IsString()
  experimentResult?: string;

  @IsOptional() @IsUUID()
  parentSolutionId?: string | null;

  @IsOptional() @IsString()
  status?: string;
}

export class UpdateSolutionDto {
  @IsOptional() @IsString() @IsNotEmpty()
  name?: string;

  @IsOptional() @IsIn(PROJECT_DOMAINS)
  domain?: 'coating' | 'anticorrosion' | 'other';

  @IsOptional() @IsString()
  content?: string;

  @IsOptional() @IsString()
  changeItems?: string;

  @IsOptional() @IsString()
  changeReason?: string;

  @IsOptional() @IsString()
  experimentResult?: string;

  @IsOptional() @IsString()
  status?: string;

  @IsOptional() @IsInt() @Min(1)
  version?: number;
}

// ============================== 材料 ==============================

export class CreateMaterialDto implements CreateMaterialRequest {
  @IsOptional() @IsUUID()
  projectId?: string | null;

  @IsString() @IsNotEmpty()
  name!: string;

  @IsOptional() @IsString()
  spec?: string;

  @IsOptional() @IsString()
  manufacturer?: string;

  @IsOptional() @IsString()
  supplier?: string;

  @IsOptional() @IsString()
  batchNo?: string;

  @IsOptional() @IsString()
  purchaseInfo?: string;

  @IsOptional() @IsString()
  qualityFiles?: string;

  @IsOptional() @IsString()
  techFiles?: string;

  @IsOptional() @IsString()
  validUntil?: string | null;

  @IsOptional() @IsArray() @IsString({ each: true })
  relatedExperimentIds?: string[];
}

// ============================== 样品 ==============================

export class CreateSampleDto implements CreateSampleRequest {
  @IsUUID()
  projectId!: string;

  @IsString() @IsNotEmpty()
  name!: string;

  @IsOptional() @IsString()
  code?: string;

  @IsOptional() @IsString()
  batchNo?: string;

  @IsOptional() @IsString()
  sourceType?: string;

  @IsOptional() @IsString()
  sourceLabel?: string;

  @IsOptional() @IsString()
  producedAt?: string | null;

  @IsOptional() @IsString()
  quantity?: string;

  @IsOptional() @IsString()
  custodian?: string;

  @IsOptional() @IsIn(SAMPLE_STATUSES)
  status?: 'produced' | 'sent' | 'received' | 'stored' | 'disposed';

  @IsOptional() @IsString()
  location?: string;

  @IsOptional() @IsString()
  note?: string;
}

export class CreateSampleEventDto implements CreateSampleEventRequest {
  @IsIn(SAMPLE_EVENT_TYPES)
  eventType!: 'produce' | 'send' | 'receive' | 'store' | 'dispose' | 'test' | 'apply';

  @IsOptional() @IsString()
  occurredAt?: string;

  @IsOptional() @IsString()
  actorName?: string;

  @IsOptional() @IsString()
  detail?: string;

  @IsOptional() @IsString()
  relatedType?: string;

  @IsOptional() @Transform(stripEmpty) @IsUUID()
  relatedId?: string;

  @IsOptional() @IsString()
  relatedLabel?: string;
}

