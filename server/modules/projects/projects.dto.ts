import type { TransformFnParams } from 'class-transformer';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type {
  CreateIssueRequest,
  CreatePlanRequest,
  CreateProgressRequest,
  CreateProjectRequest,
  CreateRequirementRequest,
  CreateRevisionRequest,
  DashboardQuery,
  ImportProjectRequest,
  PlanStatus,
  ProjectDomain,
  ProjectFlowType,
  ProjectListQuery,
  ProjectStage,
  ProjectStatus,
  UpdateDocSlotRequest,
  UpdateIssueRequest,
  UpdatePlanRequest,
  UpdateProjectRequest,
  UpdateStageRequest,
} from '@shared/api.interface';
import {
  ISSUE_STATUSES,
  PLAN_STATUSES,
  PROJECT_DOMAINS,
  PROJECT_FLOW_TYPES,
  PROJECT_STAGES,
  PROJECT_STATUSES,
  SLOT_STATUSES,
} from '@shared/api.interface';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 查询参数空串视为未传 */
const emptyToUndefined = (params: TransformFnParams): unknown =>
  params.obj[params.key] === '' ? undefined : params.value;

const toBoolean = (params: TransformFnParams): boolean =>
  params.value === true || params.value === 'true' || params.value === 1 || params.value === '1';

const toOptionalNumber = (params: TransformFnParams): unknown =>
  params.obj[params.key] === '' || params.obj[params.key] === undefined
    ? undefined
    : params.value;

const uuidOrNull = ({ value }: TransformFnParams): string | null => {
  if (value === null || value === undefined || value === '' || value === 'null') {
    return null;
  }
  return String(value);
};

// ============================== 需求登记 ==============================

export class CreateRequirementDto implements CreateRequirementRequest {
  @IsString()
  @IsNotEmpty({ message: '需求标题不能为空' })
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  background?: string;

  @IsOptional()
  @IsString()
  customerNeed?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  targetProduct?: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  proposerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  proposerName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  source?: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  projectId?: string | null;

  @IsOptional()
  @IsString()
  note?: string;
}

// ============================== 项目 ==============================

export class CreateProjectDto implements CreateProjectRequest {
  @IsString()
  @IsNotEmpty({ message: '项目名称不能为空' })
  @MaxLength(200)
  name!: string;

  @IsString()
  @IsIn(PROJECT_DOMAINS)
  domain!: ProjectDomain;

  @IsString()
  @IsNotEmpty({ message: '所属部门不能为空' })
  @MaxLength(80)
  department!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  product?: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ownerName?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberNames?: string[];

  @IsOptional()
  @IsString()
  background?: string;

  @IsString()
  @IsNotEmpty({ message: '项目目标不能为空' })
  objective!: string;

  @IsOptional()
  @IsString()
  targetMetrics?: string;

  @IsOptional()
  @IsString()
  expectedOutput?: string;

  @IsOptional()
  @IsString()
  technicalRoute?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '计划开始日期格式应为 YYYY-MM-DD' })
  planStart?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '计划结束日期格式应为 YYYY-MM-DD' })
  planEnd?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  code?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateRequirementDto)
  requirement?: CreateRequirementDto | null;
}

export class ImportProjectDto implements ImportProjectRequest {
  @IsString()
  @IsNotEmpty({ message: '项目名称不能为空' })
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  code?: string;

  @IsString()
  @IsIn(PROJECT_DOMAINS)
  domain!: ProjectDomain;

  @IsString()
  @IsNotEmpty({ message: '所属部门不能为空' })
  @MaxLength(80)
  department!: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ownerName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  actualStart?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  actualStartUnknown?: boolean;

  @IsString()
  @IsNotEmpty({ message: '项目目标不能为空' })
  objective!: string;

  @IsOptional()
  @IsString()
  targetMetrics?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  product?: string;

  @IsString()
  @IsIn(PROJECT_STAGES)
  stage!: ProjectStage;

  @IsString()
  @IsNotEmpty({ message: '已完成工作不能为空' })
  completedWork!: string;

  @IsString()
  @IsNotEmpty({ message: '下一步计划不能为空' })
  nextPlan!: string;

  @IsOptional()
  @IsString()
  solution?: string;

  @IsOptional()
  @IsString()
  results?: string;

  @IsOptional()
  @IsString()
  reports?: string;

  @IsOptional()
  @IsString()
  unresolved?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '上线日期格式应为 YYYY-MM-DD' })
  launchDate?: string;
}

export class UpdateProjectDto implements UpdateProjectRequest {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '项目名称不能为空' })
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @IsIn(PROJECT_DOMAINS)
  domain?: ProjectDomain;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '所属部门不能为空' })
  @MaxLength(80)
  department?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  product?: string | null;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ownerName?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberNames?: string[];

  @IsOptional()
  @IsString()
  background?: string | null;

  @IsOptional()
  @IsString()
  objective?: string | null;

  @IsOptional()
  @IsString()
  targetMetrics?: string | null;

  @IsOptional()
  @IsString()
  expectedOutput?: string | null;

  @IsOptional()
  @IsString()
  technicalRoute?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '计划开始日期格式应为 YYYY-MM-DD' })
  planStart?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '计划结束日期格式应为 YYYY-MM-DD' })
  planEnd?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '下次更新日期格式应为 YYYY-MM-DD' })
  nextUpdateAt?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(PROJECT_STATUSES)
  status?: ProjectStatus;

  @IsOptional()
  @IsString()
  @IsIn(PROJECT_STAGES)
  stage?: ProjectStage;

  @IsOptional()
  @Transform(toOptionalNumber)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;

  @IsOptional()
  @IsString()
  changeReason?: string;
}

export class UpdateStageDto implements UpdateStageRequest {
  @IsString()
  @IsIn(PROJECT_STAGES)
  stage!: ProjectStage;

  @Transform(toOptionalNumber)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  progress!: number;

  @IsString()
  @IsNotEmpty({ message: '进展内容不能为空' })
  content!: string;

  @IsOptional()
  @IsString()
  achievements?: string;

  @IsOptional()
  @IsString()
  openIssues?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '下次更新日期格式应为 YYYY-MM-DD' })
  nextUpdateAt?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '发生日期格式应为 YYYY-MM-DD' })
  occurredAt?: string;
}

// ============================== 资料清单 / 修订 / 进度 / 问题 ==============================

export class UpdateDocSlotDto implements UpdateDocSlotRequest {
  @IsOptional()
  @IsString()
  @IsIn(SLOT_STATUSES)
  status?: 'pending' | 'uploaded' | 'na';

  @IsOptional()
  @IsString()
  note?: string;
}

export class CreateRevisionDto implements CreateRevisionRequest {
  @IsString()
  @IsNotEmpty({ message: '变更类型不能为空' })
  @MaxLength(30)
  changeType!: string;

  @IsString()
  @IsNotEmpty({ message: '变更摘要不能为空' })
  @MaxLength(200)
  summary!: string;

  @IsOptional()
  @IsString()
  oldValue?: string;

  @IsOptional()
  @IsString()
  newValue?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateIssueDto implements CreateIssueRequest {
  @IsString()
  @IsNotEmpty({ message: '问题标题不能为空' })
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  cause?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  result?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  relatedType?: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  relatedId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  relatedLabel?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '发生日期格式应为 YYYY-MM-DD' })
  occurredAt?: string;
}

export class UpdateIssueDto implements UpdateIssueRequest {
  @IsOptional()
  @IsString()
  @IsIn(ISSUE_STATUSES)
  status?: 'open' | 'resolved';

  @IsOptional()
  @IsString()
  result?: string;

  @IsOptional()
  @IsString()
  action?: string;
}

export class CreateProgressDto implements CreateProgressRequest {
  @IsString()
  @IsIn(PROJECT_STAGES)
  stage!: ProjectStage;

  @Transform(toOptionalNumber)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  progress!: number;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '发生日期格式应为 YYYY-MM-DD' })
  occurredAt?: string;

  @IsString()
  @IsNotEmpty({ message: '进展内容不能为空' })
  content!: string;

  @IsOptional()
  @IsString()
  achievements?: string;

  @IsOptional()
  @IsString()
  openIssues?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '下次更新日期格式应为 YYYY-MM-DD' })
  nextUpdateAt?: string | null;
}

// ============================== 年度计划 ==============================

export class CreatePlanDto implements CreatePlanRequest {
  @Transform(toOptionalNumber)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  planYear!: number;

  @IsString()
  @IsNotEmpty({ message: '所属部门不能为空' })
  @MaxLength(80)
  department!: string;

  @IsString()
  @IsNotEmpty({ message: '计划课题不能为空' })
  @MaxLength(200)
  topic!: string;

  @IsOptional()
  @IsString()
  objective?: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ownerName?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '截止日期格式应为 YYYY-MM-DD' })
  dueDate?: string | null;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  projectId?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(PLAN_STATUSES)
  status?: PlanStatus;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdatePlanDto implements UpdatePlanRequest {
  @IsOptional()
  @Transform(toOptionalNumber)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  planYear?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '所属部门不能为空' })
  @MaxLength(80)
  department?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '计划课题不能为空' })
  @MaxLength(200)
  topic?: string;

  @IsOptional()
  @IsString()
  objective?: string;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ownerName?: string | null;

  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN, { message: '截止日期格式应为 YYYY-MM-DD' })
  dueDate?: string | null;

  @IsOptional()
  @Transform(uuidOrNull)
  @IsString()
  projectId?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(PLAN_STATUSES)
  status?: PlanStatus;

  @IsOptional()
  @IsString()
  note?: string;
}

// ============================== 查询参数 ==============================

export class ProjectListQueryDto implements ProjectListQuery {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  department?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  ownerId?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_STAGES)
  stage?: ProjectStage;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_STATUSES)
  status?: ProjectStatus;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_DOMAINS)
  domain?: ProjectDomain;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_FLOW_TYPES)
  flowType?: ProjectFlowType;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  tag?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(['lt60', 'lt80', 'full'])
  completeness?: 'lt60' | 'lt80' | 'full';

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @Matches(DATE_PATTERN, { message: '导入起始日期格式应为 YYYY-MM-DD' })
  importedFrom?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @Matches(DATE_PATTERN, { message: '导入结束日期格式应为 YYYY-MM-DD' })
  importedTo?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class DashboardQueryDto implements DashboardQuery {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  department?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_DOMAINS)
  domain?: ProjectDomain;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  ownerId?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_FLOW_TYPES)
  flowType?: ProjectFlowType;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @IsIn(PROJECT_STATUSES)
  status?: ProjectStatus;
}

export class RequirementListQueryDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class PlanListQueryDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  department?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
