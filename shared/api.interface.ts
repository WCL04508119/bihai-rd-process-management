/* 企业研发全流程管理系统 —— 前后端共享契约 */

// ============================== 通用 ==============================

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface UserRef {
  id: string;
  name: string;
}

// ============================== 固定取值 ==============================

export const PROJECT_FLOW_TYPES = ['new', 'ongoing'] as const;
export type ProjectFlowType = (typeof PROJECT_FLOW_TYPES)[number];
export const isProjectFlowType = (v: string): v is ProjectFlowType =>
  (PROJECT_FLOW_TYPES as readonly string[]).includes(v);
export const PROJECT_FLOW_TYPE_LABELS: Record<ProjectFlowType, string> = {
  new: '上线后新立项',
  ongoing: '上线时在研',
};

export const PROJECT_DOMAINS = ['coating', 'anticorrosion', 'other'] as const;
export type ProjectDomain = (typeof PROJECT_DOMAINS)[number];
export const isProjectDomain = (v: string): v is ProjectDomain =>
  (PROJECT_DOMAINS as readonly string[]).includes(v);
export const PROJECT_DOMAIN_LABELS: Record<ProjectDomain, string> = {
  coating: '涂料',
  anticorrosion: '阴保',
  other: '其他',
};

export const DEPARTMENTS = [
  '涂料技术部',
  '阴保技术部',
  '产品创新室',
  '检测中心',
  '生产部',
  '工程技术中心',
] as const;

export const PROJECT_STAGES = [
  'initiation',
  'experiment',
  'validation',
  'pilot',
  'inspection',
  'trial',
  'closed',
] as const;
export type ProjectStage = (typeof PROJECT_STAGES)[number];
export const isProjectStage = (v: string): v is ProjectStage =>
  (PROJECT_STAGES as readonly string[]).includes(v);
export const PROJECT_STAGE_LABELS: Record<ProjectStage, string> = {
  initiation: '立项登记',
  experiment: '实验研发',
  validation: '性能验证',
  pilot: '中试',
  inspection: '第三方检测',
  trial: '客户试用',
  closed: '结题归档',
};
export const PROJECT_STAGE_SHORT_LABELS: Record<ProjectStage, string> = {
  initiation: '立项',
  experiment: '实验',
  validation: '验证',
  pilot: '中试',
  inspection: '检测',
  trial: '试用',
  closed: '结题',
};

export const PROJECT_STATUSES = ['active', 'paused', 'closed'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export const isProjectStatus = (v: string): v is ProjectStatus =>
  (PROJECT_STATUSES as readonly string[]).includes(v);
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  active: '进行中',
  paused: '暂停',
  closed: '已结题',
};

export const FILE_CATEGORIES = [
  'experiment',
  'formula',
  'process',
  'material',
  'performance',
  'pilot',
  'inspection',
  'application',
  'archive',
  'other',
] as const;
export type FileCategory = (typeof FILE_CATEGORIES)[number];
export const isFileCategory = (v: string): v is FileCategory =>
  (FILE_CATEGORIES as readonly string[]).includes(v);
export const FILE_CATEGORY_LABELS: Record<FileCategory, string> = {
  experiment: '实验记录',
  formula: '配方',
  process: '工艺',
  material: '原材料',
  performance: '性能验证',
  pilot: '中试',
  inspection: '第三方检测',
  application: '现场应用',
  archive: '结题',
  other: '其他',
};

export const FILE_STATUSES = ['provided', 'pending', 'missing', 'not_formed', 'na'] as const;
export type FileStatus = (typeof FILE_STATUSES)[number];
export const isFileStatus = (v: string): v is FileStatus =>
  (FILE_STATUSES as readonly string[]).includes(v);
export const FILE_STATUS_LABELS: Record<FileStatus, string> = {
  provided: '已提供',
  pending: '待补充',
  missing: '未找到',
  not_formed: '未形成',
  na: '不适用',
};

export const SLOT_STATUSES = ['pending', 'uploaded', 'na'] as const;
export type SlotStatus = (typeof SLOT_STATUSES)[number];
export const SLOT_STATUS_LABELS: Record<SlotStatus, string> = {
  pending: '待补充',
  uploaded: '已上传',
  na: '不适用',
};

export const ISSUE_STATUSES = ['open', 'resolved'] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];
export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  open: '未解决',
  resolved: '已解决',
};

export const EXPERIMENT_DATA_SOURCES = ['raw', 'manual', 'calculated', 'report'] as const;
export type ExperimentDataSource = (typeof EXPERIMENT_DATA_SOURCES)[number];
export const EXPERIMENT_DATA_SOURCE_LABELS: Record<ExperimentDataSource, string> = {
  raw: '原始数据',
  manual: '人工录入',
  calculated: '计算值',
  report: '最终报告',
};

export const TARGET_RESULTS = ['achieved', 'partial', 'failed', 'unknown'] as const;
export type TargetResult = (typeof TARGET_RESULTS)[number];
export const TARGET_RESULT_LABELS: Record<TargetResult, string> = {
  achieved: '达到目标',
  partial: '部分达到',
  failed: '未达到',
  unknown: '待判定',
};

export const EXPERIMENT_STATUSES = ['draft', 'submitted'] as const;
export type ExperimentStatus = (typeof EXPERIMENT_STATUSES)[number];
export const EXPERIMENT_STATUS_LABELS: Record<ExperimentStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
};

export const SAMPLE_STATUSES = ['produced', 'sent', 'received', 'stored', 'disposed'] as const;
export type SampleStatus = (typeof SAMPLE_STATUSES)[number];
export const SAMPLE_STATUS_LABELS: Record<SampleStatus, string> = {
  produced: '已制备',
  sent: '已送样',
  received: '已接收',
  stored: '保存中',
  disposed: '已处置',
};

export const SAMPLE_EVENT_TYPES = [
  'produce',
  'send',
  'receive',
  'store',
  'dispose',
  'test',
  'apply',
] as const;
export type SampleEventType = (typeof SAMPLE_EVENT_TYPES)[number];
export const SAMPLE_EVENT_LABELS: Record<SampleEventType, string> = {
  produce: '样品产生',
  send: '送样',
  receive: '接收',
  store: '保存',
  dispose: '处置',
  test: '检测',
  apply: '现场应用',
};

export const QUALIFIED_RESULTS = ['qualified', 'unqualified', 'pending', 'unknown'] as const;
export type QualifiedResult = (typeof QUALIFIED_RESULTS)[number];
export const QUALIFIED_RESULT_LABELS: Record<QualifiedResult, string> = {
  qualified: '合格',
  unqualified: '不合格',
  pending: '待出结果',
  unknown: '待判定',
};

export const STANDARD_STATUSES = ['valid', 'expiring', 'expired', 'draft'] as const;
export type StandardStatus = (typeof STANDARD_STATUSES)[number];
export const STANDARD_STATUS_LABELS: Record<StandardStatus, string> = {
  valid: '有效',
  expiring: '即将到期',
  expired: '已失效',
  draft: '草稿',
};

export const PLAN_STATUSES = ['planned', 'in_progress', 'done', 'cancelled'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  planned: '计划中',
  in_progress: '进行中',
  done: '已完成',
  cancelled: '已取消',
};

export const ARCHIVE_STATUSES = ['draft', 'archived'] as const;
export type ArchiveStatus = (typeof ARCHIVE_STATUSES)[number];
export const ARCHIVE_STATUS_LABELS: Record<ArchiveStatus, string> = {
  draft: '结题准备中',
  archived: '已归档',
};

export const KNOWLEDGE_CATEGORIES = ['document', 'experiment', 'failure', 'patent', 'case'] as const;
export type KnowledgeCategory = (typeof KNOWLEDGE_CATEGORIES)[number];
export const KNOWLEDGE_CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  document: '技术文档',
  experiment: '试验经验',
  failure: '失败经验',
  patent: '专利',
  case: '应用案例',
};

export const VISIBILITIES = ['core_team', 'department', 'management', 'all'] as const;
export type Visibility = (typeof VISIBILITIES)[number];
export const VISIBILITY_LABELS: Record<Visibility, string> = {
  core_team: '核心团队',
  department: '本部门',
  management: '管理层',
  all: '全体研发',
};

export const CORE_CATEGORIES = ['formula', 'process', 'other'] as const;
export type CoreCategory = (typeof CORE_CATEGORIES)[number];
export const CORE_CATEGORY_LABELS: Record<CoreCategory, string> = {
  formula: '核心配方',
  process: '核心工艺',
  other: '其他保密资料',
};

export const TEMPLATE_CATEGORIES = ['experiment', 'coating', 'anticorrosion', 'validation'] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];
export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  experiment: '实验指标模板',
  coating: '涂料专业模板',
  anticorrosion: '阴保专业模板',
  validation: '验证模板',
};

export const TEMPLATE_FIELD_TYPES = ['text', 'number', 'select', 'boolean'] as const;
export type TemplateFieldType = (typeof TEMPLATE_FIELD_TYPES)[number];

export const ACCOUNT_ACTIONS = [
  'enable',
  'disable',
  'transfer',
  'handover',
  'offboard',
  'login',
] as const;
export type AccountAction = (typeof ACCOUNT_ACTIONS)[number];
export const ACCOUNT_ACTION_LABELS: Record<AccountAction, string> = {
  enable: '启用账户',
  disable: '停用账户',
  transfer: '部门转移',
  handover: '项目交接',
  offboard: '离职权限回收',
  login: '登录记录',
};

export const AUDIT_ACTIONS = [
  'create',
  'update',
  'submit',
  'archive',
  'delete',
  'view',
  'download',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  create: '创建',
  update: '修改',
  submit: '提交',
  archive: '归档',
  delete: '删除',
  view: '查看',
  download: '下载',
};

// ============================== 项目 ==============================

export interface DocSlotRecord {
  id: string;
  projectId: string;
  category: FileCategory;
  name: string;
  status: SlotStatus;
  note: string | null;
  sortOrder: number;
}

export interface ProjectRecord {
  id: string;
  code: string;
  name: string;
  flowType: ProjectFlowType;
  domain: ProjectDomain;
  department: string;
  product: string | null;
  ownerId: string | null;
  ownerName: string | null;
  memberIds: string[];
  memberNames: string[];
  background: string | null;
  objective: string | null;
  targetMetrics: string | null;
  expectedOutput: string | null;
  technicalRoute: string | null;
  tags: string[];
  stage: ProjectStage;
  status: ProjectStatus;
  progress: number;
  planStart: string | null;
  planEnd: string | null;
  actualStart: string | null;
  actualStartUnknown: boolean;
  importDate: string | null;
  launchDate: string | null;
  closedAt: string | null;
  nextUpdateAt: string | null;
  planIds: string[];
  baselineCompleted: string | null;
  baselineSolution: string | null;
  baselineResults: string | null;
  baselineReports: string | null;
  baselineIssues: string | null;
  baselineNextPlan: string | null;
  baselineNote: string | null;
  baselineEnteredBy: string | null;
  baselineEnteredAt: string | null;
  completeness: number;
  lastActivityAt: string | null;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
  openIssues: number;
  experimentCount: number;
  fileCount: number;
}

export interface ProjectRevisionRecord {
  id: string;
  projectId: string;
  version: number;
  changeType: string;
  summary: string;
  oldValue: string | null;
  newValue: string | null;
  reason: string | null;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
}

export interface ProgressLogRecord {
  id: string;
  projectId: string;
  stage: ProjectStage;
  progress: number;
  occurredAt: string;
  content: string;
  achievements: string | null;
  openIssues: string | null;
  nextUpdateAt: string | null;
  isHistory: boolean;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
}

export interface IssueRecord {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  cause: string | null;
  action: string | null;
  result: string | null;
  status: IssueStatus;
  relatedType: string | null;
  relatedId: string | null;
  relatedLabel: string | null;
  occurredAt: string | null;
  resolvedAt: string | null;
  isHistory: boolean;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
}

export interface RequirementRecord {
  id: string;
  code: string;
  title: string;
  background: string | null;
  customerNeed: string | null;
  targetProduct: string | null;
  proposerId: string | null;
  proposerName: string | null;
  source: string | null;
  projectId: string | null;
  projectName: string | null;
  status: string;
  note: string | null;
  createdAt: string;
}

export interface PlanRecord {
  id: string;
  planYear: number;
  department: string;
  topic: string;
  objective: string | null;
  ownerId: string | null;
  ownerName: string | null;
  dueDate: string | null;
  projectId: string | null;
  projectName: string | null;
  projectCode: string | null;
  status: PlanStatus;
  note: string | null;
  createdAt: string;
  isDemo: boolean;
}

export interface ProjectTimelineItem {
  id: string;
  kind: string;
  title: string;
  detail: string | null;
  occurredAt: string | null;
  systemAt: string | null;
  isHistory: boolean;
  actorName: string | null;
  linkType: string | null;
  linkId: string | null;
}

export interface CreateRequirementRequest {
  title: string;
  background?: string;
  customerNeed?: string;
  targetProduct?: string;
  proposerId?: string | null;
  proposerName?: string | null;
  source?: string;
  projectId?: string | null;
  note?: string;
}

export interface CreateProjectRequest {
  name: string;
  domain: ProjectDomain;
  department: string;
  product?: string;
  ownerId?: string | null;
  ownerName?: string | null;
  memberIds?: string[];
  memberNames?: string[];
  background?: string;
  objective: string;
  targetMetrics?: string;
  expectedOutput?: string;
  technicalRoute?: string;
  tags?: string[];
  planStart?: string | null;
  planEnd?: string | null;
  code?: string;
  requirement?: CreateRequirementRequest | null;
}

export interface ImportProjectRequest {
  name: string;
  code?: string;
  domain: ProjectDomain;
  department: string;
  ownerId?: string | null;
  ownerName?: string | null;
  actualStart?: string;
  actualStartUnknown?: boolean;
  objective: string;
  targetMetrics?: string;
  product?: string;
  stage: ProjectStage;
  completedWork: string;
  nextPlan: string;
  solution?: string;
  results?: string;
  reports?: string;
  unresolved?: string;
  tags?: string[];
  note?: string;
  launchDate?: string;
}

export interface UpdateProjectRequest {
  name?: string;
  domain?: ProjectDomain;
  department?: string;
  product?: string | null;
  ownerId?: string | null;
  ownerName?: string | null;
  memberIds?: string[];
  memberNames?: string[];
  background?: string | null;
  objective?: string | null;
  targetMetrics?: string | null;
  expectedOutput?: string | null;
  technicalRoute?: string | null;
  tags?: string[];
  planStart?: string | null;
  planEnd?: string | null;
  nextUpdateAt?: string | null;
  status?: ProjectStatus;
  stage?: ProjectStage;
  progress?: number;
  changeReason?: string;
}

export interface UpdateStageRequest {
  stage: ProjectStage;
  progress: number;
  content: string;
  achievements?: string;
  openIssues?: string;
  nextUpdateAt?: string | null;
  occurredAt?: string;
}

export interface ProjectListQuery {
  keyword?: string;
  department?: string;
  ownerId?: string;
  stage?: ProjectStage;
  status?: ProjectStatus;
  domain?: ProjectDomain;
  flowType?: ProjectFlowType;
  year?: number;
  tag?: string;
  completeness?: 'lt60' | 'lt80' | 'full';
  importedFrom?: string;
  importedTo?: string;
  page?: number;
  pageSize?: number;
}

export interface ProjectDetail extends ProjectRecord {
  docSlots: DocSlotRecord[];
  revisions: ProjectRevisionRecord[];
  progressLogs: ProgressLogRecord[];
  issues: IssueRecord[];
  timeline: ProjectTimelineItem[];
  files: FileRecord[];
  experiments: ExperimentRecord[];
  archive: ArchiveRecord | null;
}

export interface UpdateDocSlotRequest {
  status?: SlotStatus;
  note?: string;
}

export interface CreateRevisionRequest {
  changeType: string;
  summary: string;
  oldValue?: string;
  newValue?: string;
  reason?: string;
}

export interface CreateIssueRequest {
  title: string;
  description?: string;
  cause?: string;
  action?: string;
  result?: string;
  relatedType?: string;
  relatedId?: string;
  relatedLabel?: string;
  occurredAt?: string;
}

export interface UpdateIssueRequest {
  status?: IssueStatus;
  result?: string;
  action?: string;
}

export interface CreateProgressRequest {
  stage: ProjectStage;
  progress: number;
  occurredAt?: string;
  content: string;
  achievements?: string;
  openIssues?: string;
  nextUpdateAt?: string | null;
}

export interface CreatePlanRequest {
  planYear: number;
  department: string;
  topic: string;
  objective?: string;
  ownerId?: string | null;
  ownerName?: string | null;
  dueDate?: string | null;
  projectId?: string | null;
  status?: PlanStatus;
  note?: string;
}

export interface UpdatePlanRequest extends Partial<CreatePlanRequest> {}

// ============================== 实验与专业记录 ==============================

export interface TemplateField {
  key: string;
  label: string;
  type: TemplateFieldType;
  unit?: string;
  precision?: number;
  required?: boolean;
  refRange?: string;
  qualifiedRule?: string;
  help?: string;
  options?: string[];
}

export interface ExperimentMetricField extends TemplateField {
  value?: string;
  origin?: ExperimentDataSource;
}

export interface TemplateRecord {
  id: string;
  code: string;
  name: string;
  domain: ProjectDomain;
  category: TemplateCategory;
  version: number;
  status: string;
  description: string | null;
  fields: TemplateField[];
  updatedAt: string;
  isDemo: boolean;
}

export interface CreateTemplateRequest {
  code?: string;
  name: string;
  domain: ProjectDomain;
  category: TemplateCategory;
  description?: string;
  fields: TemplateField[];
}

export interface ExperimentRecord {
  id: string;
  code: string;
  projectId: string;
  projectCode: string | null;
  projectName: string | null;
  stage: ProjectStage;
  title: string;
  templateId: string | null;
  templateName: string | null;
  templateVersion: number | null;
  templateFields: ExperimentMetricField[] | null;
  experimenterId: string | null;
  experimenterName: string | null;
  occurredAt: string;
  location: string | null;
  purpose: string | null;
  plannedSteps: string | null;
  environment: string | null;
  equipment: string | null;
  sampleCodes: string[];
  batchNo: string | null;
  solutionId: string | null;
  solutionVersion: string | null;
  materialBatch: string | null;
  dataSource: ExperimentDataSource;
  observations: string | null;
  calculated: string | null;
  conclusion: string | null;
  reachedTarget: TargetResult;
  failureReason: string | null;
  anomaly: string | null;
  improvement: string | null;
  fileNote: string | null;
  status: ExperimentStatus;
  parentExperimentId: string | null;
  version: number;
  isHistory: boolean;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
  fileCount: number;
}

export interface CreateExperimentRequest {
  projectId: string;
  title: string;
  stage: ProjectStage;
  templateId?: string | null;
  templateName?: string | null;
  templateVersion?: number | null;
  templateFields?: ExperimentMetricField[] | null;
  experimenterId?: string | null;
  experimenterName?: string | null;
  occurredAt: string;
  location?: string;
  purpose?: string;
  plannedSteps?: string;
  environment?: string;
  equipment?: string;
  sampleCodes?: string[];
  batchNo?: string;
  solutionId?: string | null;
  solutionVersion?: string;
  materialBatch?: string;
  dataSource?: ExperimentDataSource;
  observations?: string;
  calculated?: string;
  conclusion?: string;
  reachedTarget?: TargetResult;
  failureReason?: string;
  anomaly?: string;
  improvement?: string;
  parentExperimentId?: string | null;
  submitNow?: boolean;
}

export interface UpdateExperimentRequest {
  title?: string;
  stage?: ProjectStage;
  templateId?: string | null;
  templateName?: string | null;
  templateVersion?: number | null;
  templateFields?: ExperimentMetricField[] | null;
  experimenterId?: string | null;
  experimenterName?: string | null;
  occurredAt?: string;
  location?: string | null;
  purpose?: string | null;
  plannedSteps?: string | null;
  environment?: string | null;
  equipment?: string | null;
  sampleCodes?: string[];
  batchNo?: string | null;
  solutionId?: string | null;
  solutionVersion?: string | null;
  materialBatch?: string | null;
  dataSource?: ExperimentDataSource;
  observations?: string | null;
  calculated?: string | null;
  conclusion?: string | null;
  reachedTarget?: TargetResult;
  failureReason?: string | null;
  anomaly?: string | null;
  improvement?: string | null;
  changeReason?: string;
}

export interface ExperimentRevisionRecord {
  id: string;
  experimentId: string;
  version: number;
  changeReason: string | null;
  snapshot: ExperimentRecord | null;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
}

export interface ExperimentDiffItem {
  key: string;
  label: string;
  before: string;
  after: string;
}

export interface ExperimentDiff {
  base: ExperimentRecord;
  target: ExperimentRecord;
  changedFields: ExperimentDiffItem[];
  metricDiffs: ExperimentDiffItem[];
}

export interface TrendPoint {
  experimentId: string;
  code: string;
  occurredAt: string;
  value: number;
  sampleCode: string | null;
  solutionVersion: string | null;
}

export interface TrendResult {
  metricKey: string;
  metricLabel: string;
  unit: string | null;
  points: TrendPoint[];
}

export interface ExperimentListQuery {
  keyword?: string;
  projectId?: string;
  status?: ExperimentStatus;
  stage?: ProjectStage;
  experimenterId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface SolutionRecord {
  id: string;
  code: string;
  projectId: string;
  projectName: string | null;
  domain: ProjectDomain;
  name: string;
  version: number;
  status: string;
  content: string | null;
  changeItems: string | null;
  changeReason: string | null;
  experimentResult: string | null;
  parentSolutionId: string | null;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
  isDemo: boolean;
}

export interface CreateSolutionRequest {
  projectId: string;
  domain: ProjectDomain;
  name: string;
  content?: string;
  changeItems?: string;
  changeReason?: string;
  experimentResult?: string;
  parentSolutionId?: string | null;
  status?: string;
}

export interface MaterialRecord {
  id: string;
  code: string;
  projectId: string | null;
  projectName: string | null;
  name: string;
  spec: string | null;
  manufacturer: string | null;
  supplier: string | null;
  batchNo: string | null;
  purchaseInfo: string | null;
  qualityFiles: string | null;
  techFiles: string | null;
  validUntil: string | null;
  relatedExperimentIds: string[];
  isDemo: boolean;
  createdAt: string;
}

export interface CreateMaterialRequest {
  projectId?: string | null;
  name: string;
  spec?: string;
  manufacturer?: string;
  supplier?: string;
  batchNo?: string;
  purchaseInfo?: string;
  qualityFiles?: string;
  techFiles?: string;
  validUntil?: string | null;
  relatedExperimentIds?: string[];
}

export interface SampleEventRecord {
  id: string;
  sampleId: string;
  eventType: SampleEventType;
  occurredAt: string | null;
  actorName: string | null;
  detail: string | null;
  relatedType: string | null;
  relatedId: string | null;
  relatedLabel: string | null;
  isDemo: boolean;
}

export interface SampleRecord {
  id: string;
  code: string;
  projectId: string;
  projectName: string | null;
  name: string;
  batchNo: string | null;
  sourceType: string;
  sourceLabel: string | null;
  producedAt: string | null;
  quantity: string | null;
  custodian: string | null;
  status: SampleStatus;
  location: string | null;
  note: string | null;
  isDemo: boolean;
  createdAt: string;
  eventCount: number;
}

export interface SampleTraceItem {
  id: string;
  type: string;
  label: string;
  description: string | null;
  occurredAt: string | null;
  linkType: string | null;
  linkId: string | null;
}

export interface SampleDetail extends SampleRecord {
  events: SampleEventRecord[];
  relatedExperiments: ExperimentRecord[];
  relatedValidations: ValidationRecord[];
  relatedInspections: InspectionRecord[];
  relatedApplications: ApplicationRecord[];
  relatedPilots: PilotRecord[];
  trace: SampleTraceItem[];
}

export interface CreateSampleRequest {
  projectId: string;
  name: string;
  code?: string;
  batchNo?: string;
  sourceType?: string;
  sourceLabel?: string;
  producedAt?: string | null;
  quantity?: string;
  custodian?: string;
  status?: SampleStatus;
  location?: string;
  note?: string;
}

export interface CreateSampleEventRequest {
  eventType: SampleEventType;
  occurredAt?: string;
  actorName?: string;
  detail?: string;
  relatedType?: string;
  relatedId?: string;
  relatedLabel?: string;
}

// ============================== 验证 / 标准 / 中试 / 检测 / 应用 ==============================

export interface ValidationRecord {
  id: string;
  code: string;
  projectId: string;
  projectName: string | null;
  sampleCode: string | null;
  plan: string | null;
  method: string | null;
  equipment: string | null;
  testerId: string | null;
  testerName: string | null;
  testedAt: string;
  standardId: string | null;
  standardLabel: string | null;
  targetValue: string | null;
  measuredValue: string | null;
  unit: string | null;
  uncertainty: string | null;
  anomaly: string | null;
  qualified: QualifiedResult;
  fileNote: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CreateValidationRequest {
  projectId: string;
  sampleCode?: string;
  plan?: string;
  method?: string;
  equipment?: string;
  testerId?: string | null;
  testerName?: string | null;
  testedAt: string;
  standardId?: string | null;
  standardLabel?: string;
  targetValue?: string;
  measuredValue?: string;
  unit?: string;
  uncertainty?: string;
  anomaly?: string;
  qualified?: QualifiedResult;
  fileNote?: string;
}

export interface StandardRecord {
  id: string;
  code: string;
  name: string;
  version: string | null;
  scope: string | null;
  status: StandardStatus;
  methods: string | null;
  sourceUrl: string | null;
  projectIds: string[];
  changeNote: string | null;
  effectiveAt: string | null;
  expireAt: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CreateStandardRequest {
  code: string;
  name: string;
  version?: string;
  scope?: string;
  status?: StandardStatus;
  methods?: string;
  sourceUrl?: string;
  projectIds?: string[];
  changeNote?: string;
  effectiveAt?: string | null;
  expireAt?: string | null;
}

export interface PilotRecord {
  id: string;
  code: string;
  projectId: string;
  projectName: string | null;
  pilotDate: string;
  participants: string | null;
  solutionVersion: string | null;
  scale: string | null;
  equipment: string | null;
  keyProcess: string | null;
  criteria: string | null;
  processRecord: string | null;
  outputBatch: string | null;
  anomaly: string | null;
  corrective: string | null;
  performanceResult: string | null;
  labComparison: string | null;
  reportNote: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CreatePilotRequest {
  projectId: string;
  pilotDate: string;
  participants?: string;
  solutionVersion?: string;
  scale?: string;
  equipment?: string;
  keyProcess?: string;
  criteria?: string;
  processRecord?: string;
  outputBatch?: string;
  anomaly?: string;
  corrective?: string;
  performanceResult?: string;
  labComparison?: string;
  reportNote?: string;
}

export interface InspectionValue {
  name: string;
  unit?: string;
  value: string;
  conclusion?: string;
}

export interface InspectionRecord {
  id: string;
  code: string;
  projectId: string;
  projectName: string | null;
  sampleCode: string | null;
  agency: string;
  agencyQualification: string | null;
  sentAt: string | null;
  standard: string | null;
  requirement: string | null;
  expectedAt: string | null;
  fee: string | null;
  handlerId: string | null;
  handlerName: string | null;
  reportNo: string | null;
  issuer: string | null;
  reportDate: string | null;
  reportValues: InspectionValue[] | null;
  conclusion: QualifiedResult;
  rectification: string | null;
  reinspectionOf: string | null;
  reportNote: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CreateInspectionRequest {
  projectId: string;
  sampleCode?: string;
  agency: string;
  agencyQualification?: string;
  sentAt?: string | null;
  standard?: string;
  requirement?: string;
  expectedAt?: string | null;
  fee?: string;
  handlerId?: string | null;
  handlerName?: string | null;
  reportNo?: string;
  issuer?: string;
  reportDate?: string | null;
  reportValues?: InspectionValue[];
  conclusion?: QualifiedResult;
  rectification?: string;
  reinspectionOf?: string | null;
  reportNote?: string;
}

export interface ApplicationRecord {
  id: string;
  code: string;
  projectId: string;
  projectName: string | null;
  customer: string;
  site: string | null;
  product: string | null;
  sampleCode: string | null;
  solutionVersion: string | null;
  conditions: string | null;
  appliedAt: string;
  method: string | null;
  handlerId: string | null;
  handlerName: string | null;
  followUpAt: string | null;
  evidenceNote: string | null;
  customerFeedback: string | null;
  effectTracking: string | null;
  isCase: boolean;
  caseSummary: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CreateApplicationRequest {
  projectId: string;
  customer: string;
  site?: string;
  product?: string;
  sampleCode?: string;
  solutionVersion?: string;
  conditions?: string;
  appliedAt: string;
  method?: string;
  handlerId?: string | null;
  handlerName?: string | null;
  followUpAt?: string | null;
  evidenceNote?: string;
  customerFeedback?: string;
  effectTracking?: string;
  isCase?: boolean;
  caseSummary?: string;
}

export interface QualityListQuery {
  projectId?: string;
  keyword?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

// ============================== 附件 ==============================

export interface FileRecord {
  id: string;
  projectId: string | null;
  ownerType: string;
  ownerId: string | null;
  ownerLabel: string | null;
  category: FileCategory;
  stage: string | null;
  name: string;
  size: number;
  mime: string | null;
  ext: string | null;
  url: string | null;
  bucketId: string | null;
  filePath: string | null;
  fileStatus: FileStatus;
  note: string | null;
  actualDate: string | null;
  period: string | null;
  source: string | null;
  uploaderId: string | null;
  uploaderName: string | null;
  uploadedAt: string;
  checksum: string | null;
  version: number;
  isHistory: boolean;
  isDemo: boolean;
}

export interface CreateFileRequest {
  projectId?: string | null;
  ownerType: string;
  ownerId?: string | null;
  ownerLabel?: string;
  category: FileCategory;
  stage?: string | null;
  name: string;
  size: number;
  mime?: string;
  ext?: string;
  url?: string;
  bucketId?: string;
  filePath?: string;
  fileStatus?: FileStatus;
  note?: string;
  actualDate?: string | null;
  period?: string | null;
  source?: string;
  checksum?: string;
}

export interface UpdateFileRequest {
  category?: FileCategory;
  stage?: string | null;
  fileStatus?: FileStatus;
  note?: string | null;
  actualDate?: string | null;
  period?: string | null;
  source?: string | null;
  ownerLabel?: string;
}

export interface BatchFileUpdateRequest {
  fileIds: string[];
  category?: FileCategory;
  stage?: string | null;
  fileStatus?: FileStatus;
  note?: string;
}

export interface FileListQuery {
  projectId?: string;
  ownerType?: string;
  ownerId?: string;
  category?: FileCategory;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

// ============================== 成果 / 核心资料 / 知识 ==============================

export interface ArchiveRecord {
  id: string;
  projectId: string;
  projectCode: string | null;
  projectName: string | null;
  archiveNo: string;
  title: string;
  conclusion: string | null;
  maturity: string | null;
  resultVersion: string | null;
  unresolved: string | null;
  closedAt: string | null;
  reportNote: string | null;
  status: ArchiveStatus;
  archiveCategory: string | null;
  ipInfo: string | null;
  commercialStatus: string | null;
  operatorId: string | null;
  operatorName: string | null;
  isDemo: boolean;
  createdAt: string;
  fileCount: number;
}

export interface CreateArchiveRequest {
  projectId: string;
  title: string;
  conclusion?: string;
  maturity?: string;
  resultVersion?: string;
  unresolved?: string;
  closedAt?: string | null;
  reportNote?: string;
  status?: ArchiveStatus;
  archiveCategory?: string;
  ipInfo?: string;
  commercialStatus?: string;
}

export interface UpdateArchiveRequest extends Partial<CreateArchiveRequest> {}

export interface ArchiveSummarySection {
  label: string;
  count: number;
  items: { label: string; value: string; linkType: string | null; linkId: string | null }[];
}

export interface ArchiveSummary {
  project: ProjectRecord;
  sections: ArchiveSummarySection[];
  missingDocs: { name: string; category: FileCategory; status: SlotStatus }[];
  completeness: number;
}

export interface CoreDocRecord {
  id: string;
  code: string;
  title: string;
  projectId: string | null;
  projectName: string | null;
  category: CoreCategory;
  version: number;
  summary: string | null;
  content: string | null;
  visibility: Visibility;
  allowedUserIds: string[];
  fileNote: string | null;
  ownerId: string | null;
  ownerName: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  canAccess: boolean;
  viewCount: number;
  downloadCount: number;
}

export interface CreateCoreDocRequest {
  title: string;
  projectId?: string | null;
  category: CoreCategory;
  summary?: string;
  content?: string;
  visibility?: Visibility;
  allowedUserIds?: string[];
  fileNote?: string;
}

export interface AccessLogRecord {
  id: string;
  docId: string;
  docTitle: string;
  action: 'view' | 'download';
  userId: string | null;
  userName: string | null;
  createdAt: string;
  isDemo: boolean;
}

export interface TransferRecord {
  id: string;
  projectId: string;
  projectName: string | null;
  title: string;
  solutionVersion: string | null;
  scope: string | null;
  process: string | null;
  materialRequirement: string | null;
  inspectionRequirement: string | null;
  actualStatus: string | null;
  transferredAt: string | null;
  fileNote: string | null;
  operatorId: string | null;
  operatorName: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CreateTransferRequest {
  projectId: string;
  title: string;
  solutionVersion?: string;
  scope?: string;
  process?: string;
  materialRequirement?: string;
  inspectionRequirement?: string;
  actualStatus?: string;
  transferredAt?: string | null;
  fileNote?: string;
}

export interface KnowledgeRecord {
  id: string;
  title: string;
  category: KnowledgeCategory;
  tags: string[];
  summary: string | null;
  content: string | null;
  sourceProjectId: string | null;
  sourceLabel: string | null;
  version: number;
  status: string;
  visibility: Visibility;
  referenceCount: number;
  operatorId: string | null;
  operatorName: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateKnowledgeRequest {
  title: string;
  category: KnowledgeCategory;
  tags?: string[];
  summary?: string;
  content?: string;
  sourceProjectId?: string | null;
  visibility?: Visibility;
}

export interface UpdateKnowledgeRequest extends Partial<CreateKnowledgeRequest> {
  version?: number;
  status?: string;
}

// ============================== 审计 / 配置 ==============================

export interface AuditLogRecord {
  id: string;
  objectType: string;
  objectId: string | null;
  objectLabel: string | null;
  action: AuditAction;
  fieldSummary: string | null;
  oldValue: string | null;
  newValue: string | null;
  reason: string | null;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
  isDemo: boolean;
}

export interface AuditLogQuery {
  objectType?: string;
  action?: AuditAction;
  keyword?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface AccountEventRecord {
  id: string;
  targetUserId: string | null;
  targetUserName: string | null;
  action: AccountAction;
  detail: string | null;
  operatorId: string | null;
  operatorName: string | null;
  createdAt: string;
  isDemo: boolean;
}

export interface CreateAccountEventRequest {
  targetUserId?: string | null;
  targetUserName?: string;
  action: AccountAction;
  detail?: string;
}

export interface AppSettings {
  launchDate: string | null;
  organizationName: string;
  departments: string[];
  coreTeamUserIds: string[];
  numberingRule: string;
  reminderStaleDays: number;
  reminderPendingDays: number;
  backupPolicy: string;
  backupRpo: string;
  backupRto: string;
  retentionPolicy: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface UpdateSettingsRequest {
  launchDate?: string | null;
  organizationName?: string;
  departments?: string[];
  coreTeamUserIds?: string[];
  numberingRule?: string;
  reminderStaleDays?: number;
  reminderPendingDays?: number;
  backupPolicy?: string;
  backupRpo?: string;
  backupRto?: string;
  retentionPolicy?: string;
}

// ============================== 驾驶舱 ==============================

export interface DashboardStats {
  activeProjects: number;
  ongoingProjects: number;
  newProjects: number;
  closedProjects: number;
  experiments: number;
  pendingDocs: number;
  openIssues: number;
  archived: number;
  avgCompleteness: number;
  staleProjects: number;
}

export interface DashboardOverview {
  stats: DashboardStats;
  stageDistribution: { stage: ProjectStage; count: number }[];
  departmentDistribution: { department: string; count: number }[];
  recentProjects: ProjectRecord[];
  recentExperiments: ExperimentRecord[];
  recentInspections: InspectionRecord[];
  incompleteProjects: {
    id: string;
    code: string;
    name: string;
    department: string;
    completeness: number;
    pendingSlots: number;
  }[];
  staleProjects: { id: string; code: string; name: string; lastActivityAt: string | null; days: number }[];
  timeline: ProjectTimelineItem[];
  plans: { planYear: number; planned: number; linked: number; done: number }[];
  archiveSummary: { archived: number; transfers: number; cases: number; coreDocs: number };
}

export interface DashboardQuery {
  department?: string;
  domain?: ProjectDomain;
  ownerId?: string;
  year?: number;
  flowType?: ProjectFlowType;
  status?: ProjectStatus;
}

// ============================== 自建账号（业务身份） ==============================

export const APP_USER_ROLES = ['admin', 'member'] as const;
export type AppUserRole = (typeof APP_USER_ROLES)[number];
export const isAppUserRole = (v: string): v is AppUserRole =>
  (APP_USER_ROLES as readonly string[]).includes(v);
export const APP_USER_ROLE_LABELS: Record<AppUserRole, string> = {
  admin: '系统管理员',
  member: '普通成员',
};

export const APP_USER_STATUSES = ['active', 'disabled'] as const;
export type AppUserStatus = (typeof APP_USER_STATUSES)[number];
export const isAppUserStatus = (v: string): v is AppUserStatus =>
  (APP_USER_STATUSES as readonly string[]).includes(v);
export const APP_USER_STATUS_LABELS: Record<AppUserStatus, string> = {
  active: '启用',
  disabled: '已停用',
};

export interface AppUserRecord {
  id: string;
  username: string;
  displayName: string;
  department: string | null;
  role: AppUserRole;
  status: AppUserStatus;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AppUserOption {
  id: string;
  displayName: string;
  department: string | null;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AppUserRecord;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface CreateAppUserRequest {
  username: string;
  displayName: string;
  department?: string | null;
  role: AppUserRole;
  initialPassword: string;
}

export interface UpdateAppUserRequest {
  displayName?: string;
  department?: string | null;
  role?: AppUserRole;
  status?: AppUserStatus;
}

export interface ResetPasswordRequest {
  newPassword: string;
}
