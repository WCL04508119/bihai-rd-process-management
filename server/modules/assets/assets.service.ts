import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PG_DATABASE } from '@lark-apaas/fullstack-nestjs-core';
import type { PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, desc, eq, gte, ilike, inArray, lt, or, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import {
  rdAccountEvents,
  rdApplications,
  rdArchives,
  rdAuditLogs,
  rdCoreAccessLogs,
  rdCoreDocs,
  rdExperiments,
  rdFiles,
  rdInspections,
  rdIssues,
  rdKnowledge,
  rdMaterials,
  rdPilots,
  rdProjectDocSlots,
  rdProjects,
  rdSettings,
  rdSolutions,
  rdTransfers,
  rdValidations,
} from '@server/database/schema';
import { toDateString, toIsoString, writeAuditLog } from '@server/common/rd-audit';
import {
  DEPARTMENTS,
  FILE_CATEGORY_LABELS,
  isFileCategory,
  isProjectDomain,
  isProjectFlowType,
  isProjectStage,
  isProjectStatus,
  VISIBILITIES,
} from '@shared/api.interface';
import type {
  AccessLogRecord,
  AccountAction,
  AccountEventRecord,
  AppSettings,
  ArchiveRecord,
  ArchiveStatus,
  ArchiveSummary,
  ArchiveSummarySection,
  AuditAction,
  AuditLogRecord,
  CoreCategory,
  CoreDocRecord,
  FileCategory,
  KnowledgeCategory,
  KnowledgeRecord,
  PageResult,
  ProjectRecord,
  SlotStatus,
  TransferRecord,
  Visibility,
} from '@shared/api.interface';
import type {
  AccessLogQueryDto,
  ArchiveListQueryDto,
  AuditLogQueryDto,
  CoreDocListQueryDto,
  CreateAccountEventDto,
  CreateArchiveDto,
  CreateCoreDocDto,
  CreateKnowledgeDto,
  CreateTransferDto,
  KnowledgeListQueryDto,
  TransferListQueryDto,
  UpdateArchiveDto,
  UpdateCoreDocDto,
  UpdateKnowledgeDto,
  UpdateSettingsDto,
  UpdateTransferDto,
} from './assets.dto';

export interface Actor {
  userId: string | null;
  userName: string | null;
}

export interface CoreDocDownloadResult {
  id: string;
  title: string;
  url: string | null;
  content: string | null;
}

type SectionItem = ArchiveSummarySection['items'][number];
type ProjectRow = typeof rdProjects.$inferSelect;
type ArchiveRow = typeof rdArchives.$inferSelect;
type CoreDocRow = typeof rdCoreDocs.$inferSelect;
type AccessCount = { viewCount: number; downloadCount: number };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const EMPTY_ACCESS_COUNT: AccessCount = { viewCount: 0, downloadCount: 0 };
const DEFAULT_ORGANIZATION_NAME = '北京碧海能源装备有限公司';
const DEFAULT_NUMBERING_RULE = 'RD-{年份}-{序号}';
const DEFAULT_BACKUP_POLICY = '数据库 + 文件 + 配置及版本记录每日备份';
const DEFAULT_BACKUP_RPO = '24 小时';
const DEFAULT_BACKUP_RTO = '4 小时';
const DEFAULT_RETENTION_POLICY = '研发档案长期保留，审计日志保留 5 年';

const SETTING_LABELS: Record<string, string> = {
  launch_date: '上线日期',
  organization_name: '组织名称',
  departments: '部门列表',
  core_team_user_ids: '核心团队人员',
  numbering_rule: '编号规则',
  reminder_stale_days: '停滞提醒天数',
  reminder_pending_days: '待补资料提醒天数',
  backup_policy: '备份策略',
  backup_rpo: '恢复点目标 RPO',
  backup_rto: '恢复时间目标 RTO',
  retention_policy: '保留策略',
};

const resolvePaging = (
  page?: number,
  pageSize?: number,
): { page: number; pageSize: number; offset: number } => {
  const safePage = typeof page === 'number' && page > 0 ? Math.floor(page) : 1;
  const rawSize = typeof pageSize === 'number' && pageSize > 0 ? Math.floor(pageSize) : DEFAULT_PAGE_SIZE;
  const safeSize = Math.min(rawSize, MAX_PAGE_SIZE);
  return { page: safePage, pageSize: safeSize, offset: (safePage - 1) * safeSize };
};

const chinaToday = (): string => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const pick = (type: string): string =>
    parts.find((part: { type: string; value: string }) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
};

const buildNumber = (prefix: string, year: string, existing: string[]): string => {
  const head = `${prefix}-${year}-`;
  let max = 0;
  existing.forEach((value: string) => {
    if (!value.startsWith(head)) return;
    const seq = Number(value.slice(head.length));
    if (Number.isFinite(seq)) max = Math.max(max, seq);
  });
  return `${head}${String(max + 1).padStart(3, '0')}`;
};

const clip = (value: string | null | undefined, max = 120): string => {
  if (!value) return '';
  const text = value.trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
};

const parseStringArray = (raw: string | null | undefined): string[] | null => {
  if (raw === null || raw === undefined) return null;
  if (raw.trim().length === 0) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item: unknown): item is string => typeof item === 'string');
    }
    return [];
  } catch {
    return raw
      .split(',')
      .map((item: string) => item.trim())
      .filter((item: string) => item.length > 0);
  }
};

const readNumberSetting = (raw: string | null | undefined, fallback: number): number => {
  if (raw === null || raw === undefined || raw.trim().length === 0) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.floor(parsed) : fallback;
};

const isVisibility = (value: string): value is Visibility =>
  (VISIBILITIES as readonly string[]).includes(value);

const isCoreCategory = (value: string): value is CoreCategory =>
  value === 'formula' || value === 'process' || value === 'other';

const isKnowledgeCategory = (value: string): value is KnowledgeCategory =>
  value === 'document' ||
  value === 'experiment' ||
  value === 'failure' ||
  value === 'patent' ||
  value === 'case';

const isArchiveStatus = (value: string): value is ArchiveStatus =>
  value === 'draft' || value === 'archived';

const isAuditAction = (value: string): value is AuditAction =>
  value === 'create' ||
  value === 'update' ||
  value === 'submit' ||
  value === 'archive' ||
  value === 'delete' ||
  value === 'view' ||
  value === 'download';

const isAccountAction = (value: string): value is AccountAction =>
  value === 'enable' ||
  value === 'disable' ||
  value === 'transfer' ||
  value === 'handover' ||
  value === 'offboard' ||
  value === 'login';

const toFileCategory = (value: string): FileCategory => (isFileCategory(value) ? value : 'other');

const startOfDay = (date: string): Date => new Date(`${date}T00:00:00+08:00`);
const addDays = (value: Date, days: number): Date => new Date(value.getTime() + days * 86400000);

const mapProjectRecord = (
  row: ProjectRow,
  counts: { openIssues: number; experimentCount: number; fileCount: number },
): ProjectRecord => ({
  id: row.id,
  code: row.code,
  name: row.name,
  flowType: isProjectFlowType(row.flowType) ? row.flowType : 'new',
  domain: isProjectDomain(row.domain) ? row.domain : 'other',
  department: row.department,
  product: row.product,
  ownerId: row.ownerId,
  ownerName: row.ownerName,
  memberIds: row.memberIds,
  memberNames: row.memberNames,
  background: row.background,
  objective: row.objective,
  targetMetrics: row.targetMetrics,
  expectedOutput: row.expectedOutput,
  technicalRoute: row.technicalRoute,
  tags: row.tags,
  stage: isProjectStage(row.stage) ? row.stage : 'initiation',
  status: isProjectStatus(row.status) ? row.status : 'active',
  progress: row.progress,
  planStart: toDateString(row.planStart),
  planEnd: toDateString(row.planEnd),
  actualStart: row.actualStart,
  actualStartUnknown: row.actualStartUnknown,
  importDate: toDateString(row.importDate),
  launchDate: toDateString(row.launchDate),
  closedAt: toDateString(row.closedAt),
  nextUpdateAt: toDateString(row.nextUpdateAt),
  planIds: row.planIds,
  baselineCompleted: row.baselineCompleted,
  baselineSolution: row.baselineSolution,
  baselineResults: row.baselineResults,
  baselineReports: row.baselineReports,
  baselineIssues: row.baselineIssues,
  baselineNextPlan: row.baselineNextPlan,
  baselineNote: row.baselineNote,
  baselineEnteredBy: row.baselineEnteredBy,
  baselineEnteredAt: toIsoString(row.baselineEnteredAt),
  completeness: row.completeness,
  lastActivityAt: toIsoString(row.lastActivityAt),
  createdAt: toIsoString(row.createdAt) ?? '',
  updatedAt: toIsoString(row.updatedAt) ?? '',
  isDemo: row.isDemo,
  openIssues: counts.openIssues,
  experimentCount: counts.experimentCount,
  fileCount: counts.fileCount,
});

const mapArchive = (
  row: ArchiveRow,
  project: { code: string; name: string } | undefined,
  fileCount: number,
): ArchiveRecord => ({
  id: row.id,
  projectId: row.projectId,
  projectCode: project?.code ?? null,
  projectName: project?.name ?? null,
  archiveNo: row.archiveNo,
  title: row.title,
  conclusion: row.conclusion,
  maturity: row.maturity,
  resultVersion: row.resultVersion,
  unresolved: row.unresolved,
  closedAt: toDateString(row.closedAt),
  reportNote: row.reportNote,
  status: isArchiveStatus(row.status) ? row.status : 'draft',
  archiveCategory: row.archiveCategory,
  ipInfo: row.ipInfo,
  commercialStatus: row.commercialStatus,
  operatorId: row.operatorId,
  operatorName: row.operatorName,
  isDemo: row.isDemo,
  createdAt: toIsoString(row.createdAt) ?? '',
  fileCount,
});

const mapCoreDoc = (
  row: CoreDocRow,
  projectName: string | null,
  counts: AccessCount,
  canAccess: boolean,
): CoreDocRecord => ({
  id: row.id,
  code: row.code,
  title: row.title,
  projectId: row.projectId,
  projectName,
  category: isCoreCategory(row.category) ? row.category : 'other',
  version: row.version,
  summary: row.summary,
  content: canAccess ? row.content : null,
  visibility: isVisibility(row.visibility) ? row.visibility : 'core_team',
  allowedUserIds: row.allowedUserIds,
  fileNote: row.fileNote,
  ownerId: row.ownerId,
  ownerName: row.ownerName,
  isDemo: row.isDemo,
  createdAt: toIsoString(row.createdAt) ?? '',
  updatedAt: toIsoString(row.updatedAt) ?? '',
  canAccess,
  viewCount: counts.viewCount,
  downloadCount: counts.downloadCount,
});

const canAccessCoreDoc = (
  doc: { visibility: string; allowedUserIds: string[] },
  actor: Actor,
  coreTeamUserIds: string[],
): boolean => {
  if (!actor.userId) return false;
  if (doc.visibility !== 'core_team') {
    return doc.visibility === 'all' || doc.visibility === 'department' || doc.visibility === 'management';
  }
  return doc.allowedUserIds.includes(actor.userId) || coreTeamUserIds.includes(actor.userId);
};

const sectionOf = (label: string, items: SectionItem[]): ArchiveSummarySection => ({
  label,
  count: items.length,
  items,
});

@Injectable()
export class AssetsService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  // ============================== 归档 ==============================

  async listArchives(query: ArchiveListQueryDto): Promise<PageResult<ArchiveRecord>> {
    const { page, pageSize, offset } = resolvePaging(query.page, query.pageSize);
    const conditions: SQL[] = [];
    if (query.status) conditions.push(eq(rdArchives.status, query.status));
    if (query.projectId) conditions.push(eq(rdArchives.projectId, query.projectId));
    if (query.keyword) {
      const kw = `%${query.keyword.trim()}%`;
      const kwCondition = or(
        ilike(rdArchives.archiveNo, kw),
        ilike(rdArchives.title, kw),
        ilike(rdArchives.conclusion, kw),
        ilike(rdArchives.unresolved, kw),
      );
      if (kwCondition) conditions.push(kwCondition);
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const rows = await this.db
      .select()
      .from(rdArchives)
      .where(where)
      .orderBy(desc(rdArchives.createdAt))
      .limit(pageSize)
      .offset(offset);
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdArchives)
      .where(where);
    const total = totalRows[0]?.total ?? 0;

    const projectIds = Array.from(new Set(rows.map((row: ArchiveRow) => row.projectId)));
    const projects = projectIds.length
      ? await this.db
          .select({ id: rdProjects.id, code: rdProjects.code, name: rdProjects.name })
          .from(rdProjects)
          .where(inArray(rdProjects.id, projectIds))
      : [];
    const projectMap = new Map(projects.map((item) => [item.id, item]));

    const fileCountRows = projectIds.length
      ? await this.db
          .select({ projectId: rdFiles.projectId, total: sql<number>`count(*)::int` })
          .from(rdFiles)
          .where(
            and(
              eq(rdFiles.ownerType, 'archive'),
              eq(rdFiles.isHistory, false),
              inArray(rdFiles.projectId, projectIds),
            ),
          )
          .groupBy(rdFiles.projectId)
      : [];
    const fileCountMap = new Map<string, number>();
    fileCountRows.forEach((row: { projectId: string | null; total: number }) => {
      if (row.projectId) fileCountMap.set(row.projectId, row.total);
    });

    return {
      items: rows.map((row: ArchiveRow) =>
        mapArchive(row, projectMap.get(row.projectId), fileCountMap.get(row.projectId) ?? 0),
      ),
      total,
      page,
      pageSize,
    };
  }

  async getArchiveSummary(projectId: string): Promise<ArchiveSummary> {
    const projectRows = await this.db
      .select()
      .from(rdProjects)
      .where(eq(rdProjects.id, projectId))
      .limit(1);
    const projectRow = projectRows[0];
    if (!projectRow) throw new NotFoundException('项目不存在');

    const [openIssueRows, experimentCountRows, fileCountRows] = await Promise.all([
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(rdIssues)
        .where(and(eq(rdIssues.projectId, projectId), eq(rdIssues.status, 'open'))),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(rdExperiments)
        .where(and(eq(rdExperiments.projectId, projectId), eq(rdExperiments.isHistory, false))),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(rdFiles)
        .where(and(eq(rdFiles.projectId, projectId), eq(rdFiles.isHistory, false))),
    ]);

    const slots = await this.db
      .select()
      .from(rdProjectDocSlots)
      .where(eq(rdProjectDocSlots.projectId, projectId))
      .orderBy(rdProjectDocSlots.sortOrder);

    const experiments = await this.db
      .select()
      .from(rdExperiments)
      .where(and(eq(rdExperiments.projectId, projectId), eq(rdExperiments.isHistory, false)))
      .orderBy(desc(rdExperiments.occurredAt));

    const materials = await this.db
      .select()
      .from(rdMaterials)
      .where(eq(rdMaterials.projectId, projectId))
      .orderBy(desc(rdMaterials.createdAt));

    const solutions = await this.db
      .select()
      .from(rdSolutions)
      .where(eq(rdSolutions.projectId, projectId))
      .orderBy(desc(rdSolutions.version));

    const validations = await this.db
      .select()
      .from(rdValidations)
      .where(eq(rdValidations.projectId, projectId))
      .orderBy(desc(rdValidations.testedAt));

    const pilots = await this.db
      .select()
      .from(rdPilots)
      .where(eq(rdPilots.projectId, projectId))
      .orderBy(desc(rdPilots.pilotDate));

    const inspections = await this.db
      .select()
      .from(rdInspections)
      .where(eq(rdInspections.projectId, projectId))
      .orderBy(desc(rdInspections.createdAt));

    const applications = await this.db
      .select()
      .from(rdApplications)
      .where(eq(rdApplications.projectId, projectId))
      .orderBy(desc(rdApplications.appliedAt));

    const files = await this.db
      .select()
      .from(rdFiles)
      .where(and(eq(rdFiles.projectId, projectId), eq(rdFiles.isHistory, false)))
      .orderBy(desc(rdFiles.uploadedAt))
      .limit(200);

    const project = mapProjectRecord(projectRow, {
      openIssues: openIssueRows[0]?.total ?? 0,
      experimentCount: experimentCountRows[0]?.total ?? 0,
      fileCount: fileCountRows[0]?.total ?? 0,
    });

    const projectItems: SectionItem[] = [
      { label: '项目编号', value: project.code, linkType: 'project', linkId: project.id },
      { label: '项目名称', value: project.name, linkType: 'project', linkId: project.id },
      { label: '所属部门', value: project.department, linkType: null, linkId: null },
      { label: '项目负责人', value: project.ownerName ?? '未指定', linkType: null, linkId: null },
      { label: '研究方向', value: clip(project.objective) || '未填写', linkType: null, linkId: null },
      {
        label: '计划周期',
        value: `${project.planStart ?? '未定'} ~ ${project.planEnd ?? '未定'}`,
        linkType: null,
        linkId: null,
      },
    ];

    const experimentItems: SectionItem[] = experiments.map((row) => ({
      label: row.code,
      value: `${row.title}${row.occurredAt ? ` · ${toDateString(row.occurredAt)}` : ''}`,
      linkType: 'experiment',
      linkId: row.id,
    }));

    const materialItems: SectionItem[] = materials.map((row) => ({
      label: row.code,
      value: `${row.name}${row.spec ? ` · ${row.spec}` : ''}`,
      linkType: 'material',
      linkId: row.id,
    }));

    const solutionItems: SectionItem[] = solutions.map((row) => ({
      label: row.name,
      value: `版本 v${row.version}${row.changeReason ? ` · ${clip(row.changeReason, 60)}` : ''}`,
      linkType: 'solution',
      linkId: row.id,
    }));

    const validationItems: SectionItem[] = validations.map((row) => {
      const measured = row.measuredValue ?? '未记录';
      const target = row.targetValue ?? '未设目标';
      const unit = row.unit ? ` ${row.unit}` : '';
      return {
        label: row.code,
        value: `${measured} / ${target}${unit}`,
        linkType: 'validation',
        linkId: row.id,
      };
    });

    const pilotItems: SectionItem[] = pilots.map((row) => ({
      label: row.code,
      value: `${toDateString(row.pilotDate) ?? '未记录'}${row.scale ? ` · ${row.scale}` : ''}`,
      linkType: 'pilot',
      linkId: row.id,
    }));

    const inspectionItems: SectionItem[] = inspections.map((row) => ({
      label: row.code,
      value: `${row.agency}${row.reportNo ? ` · ${row.reportNo}` : ''}`,
      linkType: 'inspection',
      linkId: row.id,
    }));

    const applicationItems: SectionItem[] = applications.map((row) => ({
      label: row.code,
      value: `${row.customer} · ${toDateString(row.appliedAt) ?? '未记录'}`,
      linkType: 'application',
      linkId: row.id,
    }));

    const fileItems: SectionItem[] = files.map((row) => {
      const categoryLabel = FILE_CATEGORY_LABELS[toFileCategory(row.category)];
      const uploadDate = toIsoString(row.uploadedAt)?.slice(0, 10) ?? '未记录';
      return {
        label: row.name,
        value: `${categoryLabel} · ${uploadDate}`,
        linkType: 'file',
        linkId: row.id,
      };
    });

    const sections: ArchiveSummarySection[] = [
      sectionOf('立项信息', projectItems),
      sectionOf('实验记录', experimentItems),
      sectionOf('材料', materialItems),
      sectionOf('技术方案', solutionItems),
      sectionOf('性能验证', validationItems),
      sectionOf('中试', pilotItems),
      sectionOf('第三方检测', inspectionItems),
      sectionOf('现场应用', applicationItems),
      sectionOf('附件', fileItems),
    ];

    const missingDocs = slots
      .filter((row) => row.status === 'pending')
      .map((row) => ({
        name: row.name,
        category: toFileCategory(row.category),
        status: 'pending' as SlotStatus,
      }));

    return {
      project,
      sections,
      missingDocs,
      completeness: project.completeness,
    };
  }

  async createArchive(dto: CreateArchiveDto, actor: Actor): Promise<ArchiveRecord> {
    const projectRows = await this.db
      .select()
      .from(rdProjects)
      .where(eq(rdProjects.id, dto.projectId))
      .limit(1);
    const project = projectRows[0];
    if (!project) throw new NotFoundException('项目不存在');

    const closedAt = dto.closedAt ?? chinaToday();
    const year = closedAt.slice(0, 4);
    const existingRows = await this.db
      .select({ archiveNo: rdArchives.archiveNo })
      .from(rdArchives)
      .where(ilike(rdArchives.archiveNo, `ARC-${year}-%`));
    const archiveNo = buildNumber(
      'ARC',
      year,
      existingRows.map((row) => row.archiveNo),
    );

    const createdRows = await this.db
      .insert(rdArchives)
      .values({
        projectId: dto.projectId,
        archiveNo,
        title: dto.title,
        conclusion: dto.conclusion ?? null,
        maturity: dto.maturity ?? null,
        resultVersion: dto.resultVersion ?? null,
        unresolved: dto.unresolved ?? null,
        closedAt,
        reportNote: dto.reportNote ?? null,
        status: dto.status ?? 'draft',
        archiveCategory: dto.archiveCategory ?? '项目结题',
        ipInfo: dto.ipInfo ?? null,
        commercialStatus: dto.commercialStatus ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();
    const created = createdRows[0];
    if (!created) throw new ConflictException('归档记录创建失败，请重试');

    await this.db
      .update(rdProjects)
      .set({ status: 'closed', stage: 'closed', closedAt, lastActivityAt: new Date() })
      .where(eq(rdProjects.id, dto.projectId));

    await writeAuditLog(this.db, {
      objectType: 'archive',
      objectId: created.id,
      objectLabel: `${created.archiveNo} ${created.title}`,
      action: 'archive',
      fieldSummary: '项目结题归档',
      newValue: JSON.stringify({ archiveNo, closedAt, status: created.status }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    const fileCount = await this.countArchiveFiles(dto.projectId);
    return mapArchive(created, project, fileCount);
  }

  async updateArchive(id: string, dto: UpdateArchiveDto, actor: Actor): Promise<ArchiveRecord> {
    const patch: Partial<typeof rdArchives.$inferInsert> = {};
    if (dto.projectId !== undefined) patch.projectId = dto.projectId;
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.conclusion !== undefined) patch.conclusion = dto.conclusion;
    if (dto.maturity !== undefined) patch.maturity = dto.maturity;
    if (dto.resultVersion !== undefined) patch.resultVersion = dto.resultVersion;
    if (dto.unresolved !== undefined) patch.unresolved = dto.unresolved;
    if (dto.closedAt !== undefined) patch.closedAt = dto.closedAt;
    if (dto.reportNote !== undefined) patch.reportNote = dto.reportNote;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.archiveCategory !== undefined) patch.archiveCategory = dto.archiveCategory;
    if (dto.ipInfo !== undefined) patch.ipInfo = dto.ipInfo;
    if (dto.commercialStatus !== undefined) patch.commercialStatus = dto.commercialStatus;
    if (Object.keys(patch).length === 0) throw new BadRequestException('没有可更新的字段');
    patch.updatedAt = new Date();

    const updatedRows = await this.db
      .update(rdArchives)
      .set(patch)
      .where(eq(rdArchives.id, id))
      .returning({ id: rdArchives.id });
    if (updatedRows.length === 0) throw new NotFoundException('归档记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'archive',
      objectId: id,
      objectLabel: dto.title ?? null,
      action: 'update',
      fieldSummary: Object.keys(patch).filter((key: string) => key !== 'updatedAt').join(','),
      newValue: JSON.stringify(dto),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getArchiveById(id);
  }

  private async getArchiveById(id: string): Promise<ArchiveRecord> {
    const rows = await this.db.select().from(rdArchives).where(eq(rdArchives.id, id)).limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('归档记录不存在');
    const projectRows = await this.db
      .select({ code: rdProjects.code, name: rdProjects.name })
      .from(rdProjects)
      .where(eq(rdProjects.id, row.projectId))
      .limit(1);
    const fileCount = await this.countArchiveFiles(row.projectId);
    return mapArchive(row, projectRows[0], fileCount);
  }

  private async countArchiveFiles(projectId: string): Promise<number> {
    const rows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdFiles)
      .where(
        and(
          eq(rdFiles.ownerType, 'archive'),
          eq(rdFiles.projectId, projectId),
          eq(rdFiles.isHistory, false),
        ),
      );
    return rows[0]?.total ?? 0;
  }

  // ============================== 核心资料 ==============================

  async listCoreDocs(query: CoreDocListQueryDto, actor: Actor): Promise<PageResult<CoreDocRecord>> {
    const { page, pageSize, offset } = resolvePaging(query.page, query.pageSize);
    const conditions: SQL[] = [];
    if (query.category) conditions.push(eq(rdCoreDocs.category, query.category));
    if (query.keyword) {
      const kw = `%${query.keyword.trim()}%`;
      const kwCondition = or(
        ilike(rdCoreDocs.code, kw),
        ilike(rdCoreDocs.title, kw),
        ilike(rdCoreDocs.summary, kw),
      );
      if (kwCondition) conditions.push(kwCondition);
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const rows = await this.db
      .select()
      .from(rdCoreDocs)
      .where(where)
      .orderBy(desc(rdCoreDocs.updatedAt))
      .limit(pageSize)
      .offset(offset);
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdCoreDocs)
      .where(where);
    const total = totalRows[0]?.total ?? 0;

    const coreTeamUserIds = await this.getCoreTeamUserIds();
    const docIds = rows.map((row: CoreDocRow) => row.id);
    const counts = await this.loadAccessCounts(docIds);
    const projectNames = await this.loadProjectNames(
      rows.map((row: CoreDocRow) => row.projectId).filter((value: string | null): value is string => !!value),
    );

    return {
      items: rows.map((row: CoreDocRow) => {
        const allowed = canAccessCoreDoc(row, actor, coreTeamUserIds);
        return mapCoreDoc(
          row,
          row.projectId ? projectNames.get(row.projectId) ?? null : null,
          counts.get(row.id) ?? EMPTY_ACCESS_COUNT,
          allowed,
        );
      }),
      total,
      page,
      pageSize,
    };
  }

  async getCoreDoc(id: string, actor: Actor): Promise<CoreDocRecord> {
    const doc = await this.requireCoreDoc(id);
    const coreTeamUserIds = await this.getCoreTeamUserIds();
    if (!canAccessCoreDoc(doc, actor, coreTeamUserIds)) {
      throw new ForbiddenException('无权访问该核心资料');
    }
    await this.insertAccessLog(doc, actor, 'view');
    const counts = await this.loadAccessCounts([doc.id]);
    const projectNames = await this.loadProjectNames(
      doc.projectId ? [doc.projectId] : [],
    );
    return mapCoreDoc(
      doc,
      doc.projectId ? projectNames.get(doc.projectId) ?? null : null,
      counts.get(doc.id) ?? EMPTY_ACCESS_COUNT,
      true,
    );
  }

  async downloadCoreDoc(id: string, actor: Actor): Promise<CoreDocDownloadResult> {
    const doc = await this.requireCoreDoc(id);
    const coreTeamUserIds = await this.getCoreTeamUserIds();
    if (!canAccessCoreDoc(doc, actor, coreTeamUserIds)) {
      throw new ForbiddenException('无权下载该核心资料');
    }
    await this.insertAccessLog(doc, actor, 'download');

    const fileRows = await this.db
      .select({ url: rdFiles.url, filePath: rdFiles.filePath })
      .from(rdFiles)
      .where(and(eq(rdFiles.ownerType, 'core_doc'), eq(rdFiles.ownerId, doc.id)))
      .orderBy(desc(rdFiles.uploadedAt))
      .limit(1);
    const file = fileRows[0];

    return {
      id: doc.id,
      title: doc.title,
      url: file?.url ?? null,
      content: doc.content,
    };
  }

  async createCoreDoc(dto: CreateCoreDocDto, actor: Actor): Promise<CoreDocRecord> {
    if (dto.projectId) {
      const projectRows = await this.db
        .select({ id: rdProjects.id })
        .from(rdProjects)
        .where(eq(rdProjects.id, dto.projectId))
        .limit(1);
      if (!projectRows[0]) throw new NotFoundException('关联项目不存在');
    }

    const year = chinaToday().slice(0, 4);
    const existingRows = await this.db
      .select({ code: rdCoreDocs.code })
      .from(rdCoreDocs)
      .where(ilike(rdCoreDocs.code, `CORE-${year}-%`));
    const code = buildNumber(
      'CORE',
      year,
      existingRows.map((row) => row.code),
    );

    const createdRows = await this.db
      .insert(rdCoreDocs)
      .values({
        code,
        title: dto.title,
        projectId: dto.projectId ?? null,
        category: dto.category,
        version: 1,
        summary: dto.summary ?? null,
        content: dto.content ?? null,
        visibility: dto.visibility ?? 'core_team',
        allowedUserIds: dto.allowedUserIds ?? [],
        fileNote: dto.fileNote ?? null,
        ownerId: actor.userId,
        ownerName: actor.userName,
      })
      .returning();
    const created = createdRows[0];
    if (!created) throw new ConflictException('核心资料创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'core_doc',
      objectId: created.id,
      objectLabel: `${created.code} ${created.title}`,
      action: 'create',
      fieldSummary: '创建核心资料',
      newValue: JSON.stringify({ code: created.code, visibility: created.visibility }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getCoreDocForWrite(created.id);
  }

  async updateCoreDoc(id: string, dto: UpdateCoreDocDto, actor: Actor): Promise<CoreDocRecord> {
    const existing = await this.requireCoreDoc(id);
    const patch: Partial<typeof rdCoreDocs.$inferInsert> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.projectId !== undefined) patch.projectId = dto.projectId;
    if (dto.category !== undefined) patch.category = dto.category;
    if (dto.summary !== undefined) patch.summary = dto.summary;
    if (dto.content !== undefined) patch.content = dto.content;
    if (dto.visibility !== undefined) patch.visibility = dto.visibility;
    if (dto.allowedUserIds !== undefined) patch.allowedUserIds = dto.allowedUserIds;
    if (dto.fileNote !== undefined) patch.fileNote = dto.fileNote;
    if (Object.keys(patch).length === 0) throw new BadRequestException('没有可更新的字段');
    patch.updatedAt = new Date();

    const updatedRows = await this.db
      .update(rdCoreDocs)
      .set(patch)
      .where(eq(rdCoreDocs.id, id))
      .returning({ id: rdCoreDocs.id });
    if (updatedRows.length === 0) throw new NotFoundException('核心资料不存在');

    await writeAuditLog(this.db, {
      objectType: 'core_doc',
      objectId: id,
      objectLabel: `${existing.code} ${existing.title}`,
      action: 'update',
      fieldSummary: Object.keys(patch).filter((key: string) => key !== 'updatedAt').join(','),
      newValue: JSON.stringify({
        title: dto.title ?? existing.title,
        visibility: dto.visibility ?? existing.visibility,
      }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getCoreDocForWrite(id);
  }

  async listAccessLogs(query: AccessLogQueryDto): Promise<PageResult<AccessLogRecord>> {
    const { page, pageSize, offset } = resolvePaging(query.page, query.pageSize);
    const where = query.docId ? eq(rdCoreAccessLogs.docId, query.docId) : undefined;
    const rows = await this.db
      .select()
      .from(rdCoreAccessLogs)
      .where(where)
      .orderBy(desc(rdCoreAccessLogs.createdAt))
      .limit(pageSize)
      .offset(offset);
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdCoreAccessLogs)
      .where(where);
    const total = totalRows[0]?.total ?? 0;

    return {
      items: rows.map((row) => ({
        id: row.id,
        docId: row.docId,
        docTitle: row.docTitle,
        action: row.action === 'download' ? 'download' : 'view',
        userId: row.userId,
        userName: row.userName,
        createdAt: toIsoString(row.createdAt) ?? '',
        isDemo: row.isDemo,
      })),
      total,
      page,
      pageSize,
    };
  }

  private async getCoreDocForWrite(id: string): Promise<CoreDocRecord> {
    const doc = await this.requireCoreDoc(id);
    const counts = await this.loadAccessCounts([doc.id]);
    const projectNames = await this.loadProjectNames(doc.projectId ? [doc.projectId] : []);
    return mapCoreDoc(
      doc,
      doc.projectId ? projectNames.get(doc.projectId) ?? null : null,
      counts.get(doc.id) ?? EMPTY_ACCESS_COUNT,
      true,
    );
  }

  private async requireCoreDoc(id: string): Promise<CoreDocRow> {
    const rows = await this.db.select().from(rdCoreDocs).where(eq(rdCoreDocs.id, id)).limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('核心资料不存在');
    return row;
  }

  private async getCoreTeamUserIds(): Promise<string[]> {
    const rows = await this.db
      .select({ settingValue: rdSettings.settingValue })
      .from(rdSettings)
      .where(eq(rdSettings.settingKey, 'core_team_user_ids'))
      .limit(1);
    const parsed = parseStringArray(rows[0]?.settingValue ?? null);
    return parsed ?? [];
  }

  private async loadAccessCounts(docIds: string[]): Promise<Map<string, AccessCount>> {
    const result = new Map<string, AccessCount>();
    if (docIds.length === 0) return result;
    const rows = await this.db
      .select({
        docId: rdCoreAccessLogs.docId,
        action: rdCoreAccessLogs.action,
        total: sql<number>`count(*)::int`,
      })
      .from(rdCoreAccessLogs)
      .where(inArray(rdCoreAccessLogs.docId, docIds))
      .groupBy(rdCoreAccessLogs.docId, rdCoreAccessLogs.action);

    rows.forEach((row: { docId: string; action: string; total: number }) => {
      const current = result.get(row.docId) ?? { viewCount: 0, downloadCount: 0 };
      if (row.action === 'view') current.viewCount = row.total;
      if (row.action === 'download') current.downloadCount = row.total;
      result.set(row.docId, current);
    });
    return result;
  }

  private async loadProjectNames(projectIds: string[]): Promise<Map<string, string>> {
    const result = new Map<string, string>();
    if (projectIds.length === 0) return result;
    const rows = await this.db
      .select({ id: rdProjects.id, name: rdProjects.name })
      .from(rdProjects)
      .where(inArray(rdProjects.id, projectIds));
    rows.forEach((row: { id: string; name: string }) => result.set(row.id, row.name));
    return result;
  }

  private async insertAccessLog(
    doc: CoreDocRow,
    actor: Actor,
    action: 'view' | 'download',
  ): Promise<void> {
    await this.db.insert(rdCoreAccessLogs).values({
      docId: doc.id,
      docTitle: doc.title,
      action,
      userId: actor.userId,
      userName: actor.userName,
    });
  }

  // ============================== 生产移交 ==============================

  async listTransfers(query: TransferListQueryDto): Promise<PageResult<TransferRecord>> {
    const { page, pageSize, offset } = resolvePaging(query.page, query.pageSize);
    const conditions: SQL[] = [];
    if (query.projectId) conditions.push(eq(rdTransfers.projectId, query.projectId));
    if (query.keyword) {
      const kw = `%${query.keyword.trim()}%`;
      const kwCondition = or(
        ilike(rdTransfers.title, kw),
        ilike(rdTransfers.solutionVersion, kw),
        ilike(rdTransfers.actualStatus, kw),
      );
      if (kwCondition) conditions.push(kwCondition);
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const rows = await this.db
      .select()
      .from(rdTransfers)
      .where(where)
      .orderBy(desc(rdTransfers.createdAt))
      .limit(pageSize)
      .offset(offset);
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdTransfers)
      .where(where);
    const total = totalRows[0]?.total ?? 0;

    const projectNames = await this.loadProjectNames(
      Array.from(new Set(rows.map((row) => row.projectId))),
    );

    return {
      items: rows.map((row) => ({
        id: row.id,
        projectId: row.projectId,
        projectName: projectNames.get(row.projectId) ?? null,
        title: row.title,
        solutionVersion: row.solutionVersion,
        scope: row.scope,
        process: row.process,
        materialRequirement: row.materialRequirement,
        inspectionRequirement: row.inspectionRequirement,
        actualStatus: row.actualStatus,
        transferredAt: toDateString(row.transferredAt),
        fileNote: row.fileNote,
        operatorId: row.operatorId,
        operatorName: row.operatorName,
        isDemo: row.isDemo,
        createdAt: toIsoString(row.createdAt) ?? '',
      })),
      total,
      page,
      pageSize,
    };
  }

  async createTransfer(dto: CreateTransferDto, actor: Actor): Promise<TransferRecord> {
    const projectRows = await this.db
      .select({ id: rdProjects.id })
      .from(rdProjects)
      .where(eq(rdProjects.id, dto.projectId))
      .limit(1);
    if (!projectRows[0]) throw new NotFoundException('关联项目不存在');

    const createdRows = await this.db
      .insert(rdTransfers)
      .values({
        projectId: dto.projectId,
        title: dto.title,
        solutionVersion: dto.solutionVersion ?? null,
        scope: dto.scope ?? null,
        process: dto.process ?? null,
        materialRequirement: dto.materialRequirement ?? null,
        inspectionRequirement: dto.inspectionRequirement ?? null,
        actualStatus: dto.actualStatus ?? null,
        transferredAt: dto.transferredAt ?? null,
        fileNote: dto.fileNote ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();
    const created = createdRows[0];
    if (!created) throw new ConflictException('生产移交记录创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'transfer',
      objectId: created.id,
      objectLabel: created.title,
      action: 'create',
      fieldSummary: '登记生产移交',
      newValue: JSON.stringify({ title: created.title, solutionVersion: created.solutionVersion }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getTransferById(created.id);
  }

  async updateTransfer(id: string, dto: UpdateTransferDto, actor: Actor): Promise<TransferRecord> {
    const patch: Partial<typeof rdTransfers.$inferInsert> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.solutionVersion !== undefined) patch.solutionVersion = dto.solutionVersion;
    if (dto.scope !== undefined) patch.scope = dto.scope;
    if (dto.process !== undefined) patch.process = dto.process;
    if (dto.materialRequirement !== undefined) patch.materialRequirement = dto.materialRequirement;
    if (dto.inspectionRequirement !== undefined) {
      patch.inspectionRequirement = dto.inspectionRequirement;
    }
    if (dto.actualStatus !== undefined) patch.actualStatus = dto.actualStatus;
    if (dto.transferredAt !== undefined) patch.transferredAt = dto.transferredAt;
    if (dto.fileNote !== undefined) patch.fileNote = dto.fileNote;
    if (Object.keys(patch).length === 0) throw new BadRequestException('没有可更新的字段');
    patch.updatedAt = new Date();

    const updatedRows = await this.db
      .update(rdTransfers)
      .set(patch)
      .where(eq(rdTransfers.id, id))
      .returning({ id: rdTransfers.id });
    if (updatedRows.length === 0) throw new NotFoundException('生产移交记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'transfer',
      objectId: id,
      objectLabel: dto.title ?? null,
      action: 'update',
      fieldSummary: Object.keys(patch).filter((key: string) => key !== 'updatedAt').join(','),
      newValue: JSON.stringify(dto),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getTransferById(id);
  }

  private async getTransferById(id: string): Promise<TransferRecord> {
    const rows = await this.db.select().from(rdTransfers).where(eq(rdTransfers.id, id)).limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('生产移交记录不存在');
    const projectNames = await this.loadProjectNames([row.projectId]);
    return {
      id: row.id,
      projectId: row.projectId,
      projectName: projectNames.get(row.projectId) ?? null,
      title: row.title,
      solutionVersion: row.solutionVersion,
      scope: row.scope,
      process: row.process,
      materialRequirement: row.materialRequirement,
      inspectionRequirement: row.inspectionRequirement,
      actualStatus: row.actualStatus,
      transferredAt: toDateString(row.transferredAt),
      fileNote: row.fileNote,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      isDemo: row.isDemo,
      createdAt: toIsoString(row.createdAt) ?? '',
    };
  }

  // ============================== 知识资产 ==============================

  async listKnowledge(query: KnowledgeListQueryDto): Promise<PageResult<KnowledgeRecord>> {
    const { page, pageSize, offset } = resolvePaging(query.page, query.pageSize);
    const conditions: SQL[] = [];
    if (query.category) conditions.push(eq(rdKnowledge.category, query.category));
    if (query.tag) conditions.push(sql`${query.tag.trim()} = ANY(${rdKnowledge.tags})`);
    if (query.keyword) {
      const kw = `%${query.keyword.trim()}%`;
      const kwCondition = or(
        ilike(rdKnowledge.title, kw),
        ilike(rdKnowledge.summary, kw),
        sql`array_to_string(${rdKnowledge.tags}, ',') ILIKE ${kw}`,
      );
      if (kwCondition) conditions.push(kwCondition);
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const rows = await this.db
      .select()
      .from(rdKnowledge)
      .where(where)
      .orderBy(desc(rdKnowledge.updatedAt))
      .limit(pageSize)
      .offset(offset);
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdKnowledge)
      .where(where);
    const total = totalRows[0]?.total ?? 0;

    return {
      items: rows.map((row) => this.mapKnowledge(row)),
      total,
      page,
      pageSize,
    };
  }

  async createKnowledge(dto: CreateKnowledgeDto, actor: Actor): Promise<KnowledgeRecord> {
    let sourceLabel: string | null = null;
    if (dto.sourceProjectId) {
      const projectNames = await this.loadProjectNames([dto.sourceProjectId]);
      if (!projectNames.has(dto.sourceProjectId)) throw new NotFoundException('来源项目不存在');
      sourceLabel = projectNames.get(dto.sourceProjectId) ?? null;
    }

    const createdRows = await this.db
      .insert(rdKnowledge)
      .values({
        title: dto.title,
        category: dto.category,
        tags: dto.tags ?? [],
        summary: dto.summary ?? null,
        content: dto.content ?? null,
        sourceProjectId: dto.sourceProjectId ?? null,
        sourceLabel,
        version: 1,
        status: 'active',
        visibility: dto.visibility ?? 'department',
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();
    const created = createdRows[0];
    if (!created) throw new ConflictException('知识资产创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'knowledge',
      objectId: created.id,
      objectLabel: created.title,
      action: 'create',
      fieldSummary: '创建知识资产',
      newValue: JSON.stringify({ title: created.title, category: created.category }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapKnowledge(created);
  }

  async updateKnowledge(id: string, dto: UpdateKnowledgeDto, actor: Actor): Promise<KnowledgeRecord> {
    const rows = await this.db.select().from(rdKnowledge).where(eq(rdKnowledge.id, id)).limit(1);
    const existing = rows[0];
    if (!existing) throw new NotFoundException('知识资产不存在');

    const patch: Partial<typeof rdKnowledge.$inferInsert> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.category !== undefined) patch.category = dto.category;
    if (dto.tags !== undefined) patch.tags = dto.tags;
    if (dto.summary !== undefined) patch.summary = dto.summary;
    if (dto.content !== undefined) patch.content = dto.content;
    if (dto.visibility !== undefined) patch.visibility = dto.visibility;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.sourceProjectId !== undefined) {
      patch.sourceProjectId = dto.sourceProjectId;
      if (dto.sourceProjectId) {
        const projectNames = await this.loadProjectNames([dto.sourceProjectId]);
        if (!projectNames.has(dto.sourceProjectId)) throw new NotFoundException('来源项目不存在');
        patch.sourceLabel = projectNames.get(dto.sourceProjectId) ?? null;
      } else {
        patch.sourceLabel = null;
      }
    }

    const contentChanged = dto.content !== undefined && dto.content !== existing.content;
    if (dto.version !== undefined) {
      patch.version = dto.version;
    } else if (contentChanged) {
      patch.version = existing.version + 1;
    }

    if (Object.keys(patch).length === 0) throw new BadRequestException('没有可更新的字段');
    patch.updatedAt = new Date();

    const updatedRows = await this.db
      .update(rdKnowledge)
      .set(patch)
      .where(eq(rdKnowledge.id, id))
      .returning();
    const updated = updatedRows[0];
    if (!updated) throw new NotFoundException('知识资产不存在');

    await writeAuditLog(this.db, {
      objectType: 'knowledge',
      objectId: id,
      objectLabel: updated.title,
      action: 'update',
      fieldSummary: contentChanged ? `${Object.keys(patch).join(',')},version` : Object.keys(patch).join(','),
      oldValue: JSON.stringify({ version: existing.version, title: existing.title }),
      newValue: JSON.stringify({ version: updated.version, title: updated.title }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapKnowledge(updated);
  }

  private mapKnowledge(row: typeof rdKnowledge.$inferSelect): KnowledgeRecord {
    return {
      id: row.id,
      title: row.title,
      category: isKnowledgeCategory(row.category) ? row.category : 'document',
      tags: row.tags,
      summary: row.summary,
      content: row.content,
      sourceProjectId: row.sourceProjectId,
      sourceLabel: row.sourceLabel,
      version: row.version,
      status: row.status,
      visibility: isVisibility(row.visibility) ? row.visibility : 'department',
      referenceCount: row.referenceCount,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      isDemo: row.isDemo,
      createdAt: toIsoString(row.createdAt) ?? '',
      updatedAt: toIsoString(row.updatedAt) ?? '',
    };
  }

  // ============================== 操作审计 ==============================

  async listAuditLogs(query: AuditLogQueryDto): Promise<PageResult<AuditLogRecord>> {
    const { page, pageSize, offset } = resolvePaging(query.page, query.pageSize);
    const conditions: SQL[] = [];
    if (query.objectType) conditions.push(eq(rdAuditLogs.objectType, query.objectType));
    if (query.action) conditions.push(eq(rdAuditLogs.action, query.action));
    if (query.keyword) {
      const kw = `%${query.keyword.trim()}%`;
      const kwCondition = or(
        ilike(rdAuditLogs.objectLabel, kw),
        ilike(rdAuditLogs.fieldSummary, kw),
      );
      if (kwCondition) conditions.push(kwCondition);
    }
    if (query.from) conditions.push(gte(rdAuditLogs.createdAt, startOfDay(query.from)));
    if (query.to) conditions.push(lt(rdAuditLogs.createdAt, addDays(startOfDay(query.to), 1)));
    const where = conditions.length ? and(...conditions) : undefined;

    const rows = await this.db
      .select()
      .from(rdAuditLogs)
      .where(where)
      .orderBy(desc(rdAuditLogs.createdAt))
      .limit(pageSize)
      .offset(offset);
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdAuditLogs)
      .where(where);
    const total = totalRows[0]?.total ?? 0;

    return {
      items: rows.map((row) => ({
        id: row.id,
        objectType: row.objectType,
        objectId: row.objectId,
        objectLabel: row.objectLabel,
        action: isAuditAction(row.action) ? row.action : 'update',
        fieldSummary: row.fieldSummary,
        oldValue: row.oldValue,
        newValue: row.newValue,
        reason: row.reason,
        operatorId: row.operatorId,
        operatorName: row.operatorName,
        createdAt: toIsoString(row.createdAt) ?? '',
        isDemo: row.isDemo,
      })),
      total,
      page,
      pageSize,
    };
  }

  // ============================== 账号事件 ==============================

  async listAccountEvents(
    page?: number,
    pageSize?: number,
  ): Promise<PageResult<AccountEventRecord>> {
    const paging = resolvePaging(page, pageSize);
    const rows = await this.db
      .select()
      .from(rdAccountEvents)
      .orderBy(desc(rdAccountEvents.createdAt))
      .limit(paging.pageSize)
      .offset(paging.offset);
    const totalRows = await this.db.select({ total: sql<number>`count(*)::int` }).from(rdAccountEvents);

    return {
      items: rows.map((row) => this.mapAccountEvent(row)),
      total: totalRows[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createAccountEvent(
    dto: CreateAccountEventDto,
    actor: Actor,
  ): Promise<AccountEventRecord> {
    const createdRows = await this.db
      .insert(rdAccountEvents)
      .values({
        targetUserId: dto.targetUserId ?? null,
        targetUserName: dto.targetUserName ?? null,
        action: dto.action,
        detail: dto.detail ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();
    const created = createdRows[0];
    if (!created) throw new ConflictException('账号事件记录失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'account_event',
      objectId: created.id,
      objectLabel: created.targetUserName ?? created.targetUserId ?? '账号操作',
      action: 'create',
      fieldSummary: `账号动作：${created.action}`,
      newValue: JSON.stringify({ action: created.action, detail: created.detail }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapAccountEvent(created);
  }

  private mapAccountEvent(row: typeof rdAccountEvents.$inferSelect): AccountEventRecord {
    return {
      id: row.id,
      targetUserId: row.targetUserId,
      targetUserName: row.targetUserName,
      action: isAccountAction(row.action) ? row.action : 'login',
      detail: row.detail,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      createdAt: toIsoString(row.createdAt) ?? '',
      isDemo: row.isDemo,
    };
  }

  // ============================== 系统配置 ==============================

  async getSettings(): Promise<AppSettings> {
    const rows = await this.db
      .select({
        settingKey: rdSettings.settingKey,
        settingValue: rdSettings.settingValue,
        updatedAt: rdSettings.updatedAt,
      })
      .from(rdSettings);

    const valueMap = new Map<string, string | null>();
    let latestUpdatedAt: Date | null = null;
    rows.forEach((row: { settingKey: string; settingValue: string | null; updatedAt: Date }) => {
      valueMap.set(row.settingKey, row.settingValue);
      if (!latestUpdatedAt || row.updatedAt.getTime() > latestUpdatedAt.getTime()) {
        latestUpdatedAt = row.updatedAt;
      }
    });

    const auditRows = await this.db
      .select({ operatorName: rdAuditLogs.operatorName })
      .from(rdAuditLogs)
      .where(eq(rdAuditLogs.objectType, 'settings'))
      .orderBy(desc(rdAuditLogs.createdAt))
      .limit(1);

    const departments = parseStringArray(valueMap.get('departments') ?? null);
    const coreTeamUserIds = parseStringArray(valueMap.get('core_team_user_ids') ?? null);

    const launchDateRaw = valueMap.get('launch_date');
    const launchDate = launchDateRaw && launchDateRaw.trim().length > 0 ? launchDateRaw : null;

    return {
      launchDate,
      organizationName: valueMap.get('organization_name') ?? DEFAULT_ORGANIZATION_NAME,
      departments: departments ?? [...DEPARTMENTS],
      coreTeamUserIds: coreTeamUserIds ?? [],
      numberingRule: valueMap.get('numbering_rule') ?? DEFAULT_NUMBERING_RULE,
      reminderStaleDays: readNumberSetting(valueMap.get('reminder_stale_days') ?? null, 30),
      reminderPendingDays: readNumberSetting(valueMap.get('reminder_pending_days') ?? null, 7),
      backupPolicy: valueMap.get('backup_policy') ?? DEFAULT_BACKUP_POLICY,
      backupRpo: valueMap.get('backup_rpo') ?? DEFAULT_BACKUP_RPO,
      backupRto: valueMap.get('backup_rto') ?? DEFAULT_BACKUP_RTO,
      retentionPolicy: valueMap.get('retention_policy') ?? DEFAULT_RETENTION_POLICY,
      updatedAt: latestUpdatedAt ? latestUpdatedAt.toISOString() : null,
      updatedBy: auditRows[0]?.operatorName ?? null,
    };
  }

  async updateSettings(dto: UpdateSettingsDto, actor: Actor): Promise<AppSettings> {
    const entries: { key: string; value: string | null }[] = [];
    const push = (key: string, value: string | null): void => {
      entries.push({ key, value });
    };

    if (dto.launchDate !== undefined) {
      const launchDate = dto.launchDate && dto.launchDate.trim().length > 0 ? dto.launchDate : null;
      push('launch_date', launchDate);
    }
    if (dto.organizationName !== undefined) push('organization_name', dto.organizationName);
    if (dto.departments !== undefined) push('departments', JSON.stringify(dto.departments));
    if (dto.coreTeamUserIds !== undefined) {
      push('core_team_user_ids', JSON.stringify(dto.coreTeamUserIds));
    }
    if (dto.numberingRule !== undefined) push('numbering_rule', dto.numberingRule);
    if (dto.reminderStaleDays !== undefined) {
      push('reminder_stale_days', String(dto.reminderStaleDays));
    }
    if (dto.reminderPendingDays !== undefined) {
      push('reminder_pending_days', String(dto.reminderPendingDays));
    }
    if (dto.backupPolicy !== undefined) push('backup_policy', dto.backupPolicy);
    if (dto.backupRpo !== undefined) push('backup_rpo', dto.backupRpo);
    if (dto.backupRto !== undefined) push('backup_rto', dto.backupRto);
    if (dto.retentionPolicy !== undefined) push('retention_policy', dto.retentionPolicy);

    if (entries.length === 0) throw new BadRequestException('没有需要保存的配置项');

    for (const entry of entries) {
      const label = SETTING_LABELS[entry.key] ?? entry.key;
      await this.db
        .insert(rdSettings)
        .values({ settingKey: entry.key, settingValue: entry.value, label })
        .onConflictDoUpdate({
          target: rdSettings.settingKey,
          set: { settingValue: entry.value, label, updatedAt: new Date() },
        });
    }

    await writeAuditLog(this.db, {
      objectType: 'settings',
      objectLabel: '系统配置',
      action: 'update',
      fieldSummary: clip(entries.map((entry) => entry.key).join(','), 300),
      newValue: clip(JSON.stringify(entries), 2000),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getSettings();
  }
}
