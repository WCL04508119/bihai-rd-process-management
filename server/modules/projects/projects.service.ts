import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { PG_DATABASE } from '@lark-apaas/fullstack-nestjs-core';
import { and, count, desc, eq, gte, ilike, inArray, isNotNull, lt, lte, or, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import {
  rdApplications,
  rdArchives,
  rdCoreDocs,
  rdExperiments,
  rdFiles,
  rdInspections,
  rdIssues,
  rdPilots,
  rdPlans,
  rdProgressLogs,
  rdProjectDocSlots,
  rdProjectRevisions,
  rdProjects,
  rdRequirements,
  rdSettings,
  rdTransfers,
  rdValidations,
} from '@server/database/schema';
import { toIsoString, writeAuditLog } from '@server/common/rd-audit';
import type {
  ArchiveRecord,
  DashboardOverview,
  DocSlotRecord,
  ExperimentMetricField,
  ExperimentRecord,
  FileCategory,
  FileRecord,
  InspectionRecord,
  InspectionValue,
  IssueRecord,
  PageResult,
  PlanRecord,
  ProgressLogRecord,
  ProjectDetail,
  ProjectDomain,
  ProjectFlowType,
  ProjectRecord,
  ProjectRevisionRecord,
  ProjectStage,
  ProjectStatus,
  ProjectTimelineItem,
  RequirementRecord,
} from '@shared/api.interface';
import {
  ARCHIVE_STATUSES,
  EXPERIMENT_DATA_SOURCES,
  EXPERIMENT_STATUSES,
  ISSUE_STATUSES,
  PLAN_STATUSES,
  PROJECT_DOMAINS,
  PROJECT_FLOW_TYPES,
  PROJECT_STAGE_LABELS,
  PROJECT_STAGES,
  PROJECT_STATUSES,
  QUALIFIED_RESULTS,
  SLOT_STATUSES,
  TARGET_RESULTS,
  isFileCategory,
  isFileStatus,
  isProjectDomain,
  isProjectFlowType,
  isProjectStage,
  isProjectStatus,
} from '@shared/api.interface';
import type {
  CreateIssueDto,
  CreatePlanDto,
  CreateProgressDto,
  CreateProjectDto,
  CreateRequirementDto,
  CreateRevisionDto,
  DashboardQueryDto,
  ImportProjectDto,
  PlanListQueryDto,
  ProjectListQueryDto,
  RequirementListQueryDto,
  UpdateDocSlotDto,
  UpdateIssueDto,
  UpdatePlanDto,
  UpdateProjectDto,
  UpdateStageDto,
} from './projects.dto';

export interface ProjectActor {
  userId: string | null;
  userName: string | null;
}

interface ProjectCounts {
  openIssues: number;
  experimentCount: number;
  fileCount: number;
}

type ProjectRow = typeof rdProjects.$inferSelect;
type DocSlotRow = typeof rdProjectDocSlots.$inferSelect;
type RevisionRow = typeof rdProjectRevisions.$inferSelect;
type ProgressRow = typeof rdProgressLogs.$inferSelect;
type IssueRow = typeof rdIssues.$inferSelect;
type ExperimentRow = typeof rdExperiments.$inferSelect;
type FileRow = typeof rdFiles.$inferSelect;
type ArchiveRow = typeof rdArchives.$inferSelect;
type InspectionRow = typeof rdInspections.$inferSelect;
type RequirementRow = typeof rdRequirements.$inferSelect;
type PlanRow = typeof rdPlans.$inferSelect;

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const DEFAULT_STALE_DAYS = 30;
const CODE_RETRY_LIMIT = 5;

/** PRJ-04 十个资料类别（顺序即展示顺序） */
const DOC_SLOT_TEMPLATE: ReadonlyArray<{ category: FileCategory; name: string }> = [
  { category: 'experiment', name: '实验记录' },
  { category: 'formula', name: '配方文件' },
  { category: 'process', name: '工艺文件' },
  { category: 'material', name: '原材料资料' },
  { category: 'performance', name: '性能验证报告' },
  { category: 'pilot', name: '中试报告' },
  { category: 'inspection', name: '第三方检测报告' },
  { category: 'application', name: '现场应用资料' },
  { category: 'archive', name: '结题报告' },
  { category: 'other', name: '其他资料' },
];

const todayString = (): string => new Date().toISOString().slice(0, 10);

const pickEnum = <T extends string>(values: readonly T[], value: string, fallback: T): T =>
  (values as readonly string[]).includes(value) ? (value as T) : fallback;

const normalizeTimelineAt = (value: string | null): string => {
  if (!value) return '';
  return value.length === 10 ? `${value}T00:00:00.000Z` : value;
};

const asMetricFields = (value: unknown): ExperimentMetricField[] | null =>
  Array.isArray(value) ? (value as ExperimentMetricField[]) : null;

const asInspectionValues = (value: unknown): InspectionValue[] | null =>
  Array.isArray(value) ? (value as InspectionValue[]) : null;

const toJsonText = (value: Record<string, unknown>): string => JSON.stringify(value);

const truncate = (value: string, limit: number): string =>
  value.length > limit ? value.slice(0, limit) : value;

@Injectable()
export class ProjectsService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  // ============================== 项目列表 ==============================

  async listProjects(query: ProjectListQueryDto): Promise<PageResult<ProjectRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const conditions: SQL[] = this.buildScopeConditions(query);

    const keyword = query.keyword?.trim();
    if (keyword) {
      const like = `%${keyword}%`;
      const keywordCondition = or(
        ilike(rdProjects.code, like),
        ilike(rdProjects.name, like),
        ilike(rdProjects.product, like),
        sql`array_to_string(${rdProjects.tags}, ',') ilike ${like}`,
      );
      if (keywordCondition) conditions.push(keywordCondition);
    }
    if (query.stage) conditions.push(eq(rdProjects.stage, query.stage));
    if (query.tag) conditions.push(sql`${query.tag} = ANY(${rdProjects.tags})`);
    if (query.completeness === 'lt60') conditions.push(lt(rdProjects.completeness, 60));
    if (query.completeness === 'lt80') conditions.push(lt(rdProjects.completeness, 80));
    if (query.completeness === 'full') conditions.push(gte(rdProjects.completeness, 100));
    if (query.importedFrom) conditions.push(gte(rdProjects.importDate, query.importedFrom));
    if (query.importedTo) conditions.push(lte(rdProjects.importDate, query.importedTo));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const totalRows = await this.db.select({ total: count() }).from(rdProjects).where(where);
    const total = Number(totalRows[0]?.total ?? 0);

    const rows = await this.db
      .select()
      .from(rdProjects)
      .where(where)
      .orderBy(sql`${rdProjects.lastActivityAt} desc nulls last`, desc(rdProjects.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const counts = await this.projectCounts(rows.map((row) => row.id));
    const items = rows.map((row) =>
      this.mapProject(row, counts.get(row.id) ?? { openIssues: 0, experimentCount: 0, fileCount: 0 }),
    );

    return { items, total, page, pageSize };
  }

  // ============================== 研发驾驶舱 ==============================

  async overview(query: DashboardQueryDto): Promise<DashboardOverview> {
    const conditions = this.buildScopeConditions(query);
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const projectRows = await this.db
      .select()
      .from(rdProjects)
      .where(where)
      .orderBy(sql`${rdProjects.lastActivityAt} desc nulls last`, desc(rdProjects.createdAt));

    const staleDays = await this.getStaleDays();
    const planStats = await this.planStats(query.year);
    const ids = projectRows.map((row) => row.id);
    const now = Date.now();
    const staleCutoff = now - staleDays * DAY_MS;

    if (ids.length === 0) {
      return {
        stats: {
          activeProjects: 0,
          ongoingProjects: 0,
          newProjects: 0,
          closedProjects: 0,
          experiments: 0,
          pendingDocs: 0,
          openIssues: 0,
          archived: 0,
          avgCompleteness: 0,
          staleProjects: 0,
        },
        stageDistribution: PROJECT_STAGES.map((stage) => ({ stage, count: 0 })),
        departmentDistribution: [],
        recentProjects: [],
        recentExperiments: [],
        recentInspections: [],
        incompleteProjects: [],
        staleProjects: [],
        timeline: [],
        plans: planStats,
        archiveSummary: { archived: 0, transfers: 0, cases: 0, coreDocs: 0 },
      };
    }

    const [
      openIssueRows,
      experimentTotalRows,
      pendingDocRows,
      archivedRows,
      transferRows,
      caseRows,
      coreDocRows,
    ] = await Promise.all([
      this.db
        .select({ total: count() })
        .from(rdIssues)
        .where(and(inArray(rdIssues.projectId, ids), eq(rdIssues.status, 'open'))),
      this.db.select({ total: count() }).from(rdExperiments).where(inArray(rdExperiments.projectId, ids)),
      this.db
        .select({ total: count() })
        .from(rdProjectDocSlots)
        .where(and(inArray(rdProjectDocSlots.projectId, ids), eq(rdProjectDocSlots.status, 'pending'))),
      this.db
        .select({ total: count() })
        .from(rdArchives)
        .where(and(inArray(rdArchives.projectId, ids), eq(rdArchives.status, 'archived'))),
      this.db.select({ total: count() }).from(rdTransfers).where(inArray(rdTransfers.projectId, ids)),
      this.db
        .select({ total: count() })
        .from(rdApplications)
        .where(and(inArray(rdApplications.projectId, ids), eq(rdApplications.isCase, true))),
      this.db.select({ total: count() }).from(rdCoreDocs).where(inArray(rdCoreDocs.projectId, ids)),
    ]);

    const projectById = new Map<string, ProjectRow>(projectRows.map((row) => [row.id, row]));

    const stageCounter = new Map<ProjectStage, number>();
    const departmentCounter = new Map<string, number>();
    let completenessSum = 0;
    let activeProjects = 0;
    let ongoingProjects = 0;
    let newProjects = 0;
    let closedProjects = 0;
    const staleCandidates: { row: ProjectRow; at: number }[] = [];

    projectRows.forEach((row) => {
      const stage = isProjectStage(row.stage) ? row.stage : 'initiation';
      stageCounter.set(stage, (stageCounter.get(stage) ?? 0) + 1);
      departmentCounter.set(row.department, (departmentCounter.get(row.department) ?? 0) + 1);
      completenessSum += row.completeness;
      if (row.status === 'active') activeProjects += 1;
      if (row.status === 'closed') closedProjects += 1;
      if (row.flowType === 'ongoing') ongoingProjects += 1;
      if (row.flowType === 'new') newProjects += 1;
      const activityAt = (row.lastActivityAt ?? row.createdAt).getTime();
      if (row.status === 'active' && activityAt < staleCutoff) staleCandidates.push({ row, at: activityAt });
    });

    const recentProjectRows = projectRows.slice(0, 6);
    const recentCounts = await this.projectCounts(recentProjectRows.map((row) => row.id));

    const experimentRows = await this.db
      .select()
      .from(rdExperiments)
      .where(inArray(rdExperiments.projectId, ids))
      .orderBy(desc(rdExperiments.occurredAt), desc(rdExperiments.createdAt))
      .limit(8);
    const experimentFileCounts = await this.ownerFileCounts(
      'experiment',
      experimentRows.map((row) => row.id),
    );
    const recentExperiments = experimentRows.map((row) => {
      const project = projectById.get(row.projectId);
      return this.mapExperiment(
        row,
        project?.name ?? null,
        project?.code ?? null,
        experimentFileCounts.get(row.id) ?? 0,
      );
    });

    const inspectionRows = await this.db
      .select()
      .from(rdInspections)
      .where(inArray(rdInspections.projectId, ids))
      .orderBy(sql`coalesce(${rdInspections.reportDate}, ${rdInspections.sentAt}) desc nulls last`, desc(rdInspections.createdAt))
      .limit(5);
    const recentInspections = inspectionRows.map((row) =>
      this.mapInspection(row, projectById.get(row.projectId)?.name ?? null),
    );

    const incompleteRows = projectRows
      .filter((row) => row.status === 'active' && row.completeness < 100)
      .sort((a, b) => a.completeness - b.completeness)
      .slice(0, 8);
    const incompleteSlotCounts = await this.projectPendingSlotCounts(incompleteRows.map((row) => row.id));

    staleCandidates.sort((a, b) => a.at - b.at);
    const staleProjects = staleCandidates.slice(0, 8).map((item) => ({
      id: item.row.id,
      code: item.row.code,
      name: item.row.name,
      lastActivityAt: toIsoString(item.row.lastActivityAt ?? item.row.createdAt),
      days: Math.floor((now - item.at) / DAY_MS),
    }));

    const timelineRows = await this.db
      .select()
      .from(rdProgressLogs)
      .where(inArray(rdProgressLogs.projectId, ids))
      .orderBy(desc(rdProgressLogs.occurredAt), desc(rdProgressLogs.createdAt))
      .limit(12);

    const timeline: ProjectTimelineItem[] = [
      ...timelineRows.map((row) => this.progressTimelineItem(row)),
      ...recentExperiments.map((experiment) => this.experimentTimelineItem(experiment)),
    ]
      .sort((a, b) => normalizeTimelineAt(b.occurredAt ?? b.systemAt).localeCompare(normalizeTimelineAt(a.occurredAt ?? a.systemAt)))
      .slice(0, 20);

    return {
      stats: {
        activeProjects,
        ongoingProjects,
        newProjects,
        closedProjects,
        experiments: Number(experimentTotalRows[0]?.total ?? 0),
        pendingDocs: Number(pendingDocRows[0]?.total ?? 0),
        openIssues: Number(openIssueRows[0]?.total ?? 0),
        archived: Number(archivedRows[0]?.total ?? 0),
        avgCompleteness: Math.round(completenessSum / projectRows.length),
        staleProjects: staleCandidates.length,
      },
      stageDistribution: PROJECT_STAGES.map((stage) => ({ stage, count: stageCounter.get(stage) ?? 0 })),
      departmentDistribution: Array.from(departmentCounter.entries())
        .map(([department, value]) => ({ department, count: value }))
        .sort((a, b) => b.count - a.count),
      recentProjects: recentProjectRows.map((row) =>
        this.mapProject(row, recentCounts.get(row.id) ?? { openIssues: 0, experimentCount: 0, fileCount: 0 }),
      ),
      recentExperiments,
      recentInspections,
      incompleteProjects: incompleteRows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        department: row.department,
        completeness: row.completeness,
        pendingSlots: incompleteSlotCounts.get(row.id) ?? 0,
      })),
      staleProjects,
      timeline,
      plans: planStats,
      archiveSummary: {
        archived: Number(archivedRows[0]?.total ?? 0),
        transfers: Number(transferRows[0]?.total ?? 0),
        cases: Number(caseRows[0]?.total ?? 0),
        coreDocs: Number(coreDocRows[0]?.total ?? 0),
      },
    };
  }

  // ============================== 项目详情 ==============================

  async getProject(id: string): Promise<ProjectDetail> {
    const project = await this.findProjectRow(id);

    const [
      docSlotRows,
      revisionRows,
      progressRows,
      issueRows,
      fileRows,
      experimentRows,
      archiveRows,
      validationRows,
      pilotRows,
      inspectionRows,
      applicationRows,
      counts,
    ] = await Promise.all([
      this.db
        .select()
        .from(rdProjectDocSlots)
        .where(eq(rdProjectDocSlots.projectId, id))
        .orderBy(rdProjectDocSlots.sortOrder),
      this.db
        .select()
        .from(rdProjectRevisions)
        .where(eq(rdProjectRevisions.projectId, id))
        .orderBy(desc(rdProjectRevisions.version), desc(rdProjectRevisions.createdAt)),
      this.db
        .select()
        .from(rdProgressLogs)
        .where(eq(rdProgressLogs.projectId, id))
        .orderBy(desc(rdProgressLogs.occurredAt), desc(rdProgressLogs.createdAt)),
      this.db
        .select()
        .from(rdIssues)
        .where(eq(rdIssues.projectId, id))
        .orderBy(desc(rdIssues.createdAt)),
      this.db
        .select()
        .from(rdFiles)
        .where(eq(rdFiles.projectId, id))
        .orderBy(desc(rdFiles.uploadedAt))
        .limit(50),
      this.db
        .select()
        .from(rdExperiments)
        .where(eq(rdExperiments.projectId, id))
        .orderBy(desc(rdExperiments.occurredAt), desc(rdExperiments.createdAt))
        .limit(20),
      this.db
        .select()
        .from(rdArchives)
        .where(eq(rdArchives.projectId, id))
        .orderBy(desc(rdArchives.createdAt))
        .limit(1),
      this.db.select().from(rdValidations).where(eq(rdValidations.projectId, id)),
      this.db.select().from(rdPilots).where(eq(rdPilots.projectId, id)),
      this.db.select().from(rdInspections).where(eq(rdInspections.projectId, id)),
      this.db.select().from(rdApplications).where(eq(rdApplications.projectId, id)),
      this.projectCounts([id]),
    ]);

    const experimentFileCounts = await this.ownerFileCounts(
      'experiment',
      experimentRows.map((row) => row.id),
    );
    const experiments = experimentRows.map((row) =>
      this.mapExperiment(row, project.name, project.code, experimentFileCounts.get(row.id) ?? 0),
    );

    let archive: ArchiveRecord | null = null;
    const archiveRow = archiveRows[0];
    if (archiveRow) {
      const archiveFileCounts = await this.ownerFileCounts('archive', [archiveRow.id]);
      archive = this.mapArchive(archiveRow, project.name, project.code, archiveFileCounts.get(archiveRow.id) ?? 0);
    }

    const docSlots = docSlotRows.map((row) => this.mapDocSlot(row));
    const progressLogs = progressRows.map((row) => this.mapProgress(row));
    const revisions = revisionRows.map((row) => this.mapRevision(row));

    const timeline = this.buildTimeline({
      project,
      progressLogs,
      experiments,
      revisions,
      files: fileRows.map((row) => this.mapFile(row)),
      validations: validationRows,
      pilots: pilotRows,
      inspections: inspectionRows,
      applications: applicationRows,
    });

    return {
      ...this.mapProject(project, counts.get(id) ?? { openIssues: 0, experimentCount: 0, fileCount: 0 }),
      docSlots,
      revisions,
      progressLogs,
      issues: issueRows.map((row) => this.mapIssue(row)),
      timeline,
      files: fileRows.map((row) => this.mapFile(row)),
      experiments,
      archive,
    };
  }

  // ============================== 创建项目 ==============================

  async createProject(dto: CreateProjectDto, actor: ProjectActor): Promise<ProjectDetail> {
    const launchDate = await this.getSettingValue('launch_date');
    const requestedCode = dto.code?.trim() ? dto.code.trim() : null;
    if (requestedCode) {
      await this.assertCodeAvailable(requestedCode);
    }

    const requirementCode = dto.requirement ? await this.nextRequirementCode() : null;
    let code: string | null = requestedCode;
    let createdId: string | null = null;

    for (let attempt = 0; attempt < CODE_RETRY_LIMIT && !createdId; attempt += 1) {
      const candidate = code ?? (await this.nextProjectCode());
      code = candidate;
      try {
        createdId = await this.db.transaction(async (tx) => {
          const projectId = randomUUID();
          await tx.insert(rdProjects).values({
            id: projectId,
            code: candidate,
            name: dto.name.trim(),
            flowType: 'new',
            domain: dto.domain,
            department: dto.department,
            product: dto.product ?? null,
            ownerId: dto.ownerId ?? null,
            ownerName: dto.ownerName ?? null,
            memberIds: dto.memberIds ?? [],
            memberNames: dto.memberNames ?? [],
            background: dto.background ?? null,
            objective: dto.objective,
            targetMetrics: dto.targetMetrics ?? null,
            expectedOutput: dto.expectedOutput ?? null,
            technicalRoute: dto.technicalRoute ?? null,
            tags: dto.tags ?? [],
            stage: 'initiation',
            status: 'active',
            progress: 0,
            planStart: dto.planStart ?? null,
            planEnd: dto.planEnd ?? null,
            launchDate,
            completeness: 0,
            lastActivityAt: new Date(),
          });

          await tx.insert(rdProjectDocSlots).values(
            DOC_SLOT_TEMPLATE.map((slot, index) => ({
              projectId,
              category: slot.category,
              name: slot.name,
              status: 'pending',
              sortOrder: index + 1,
            })),
          );

          const requirement: CreateRequirementDto | null = dto.requirement ?? null;
          if (requirement && requirementCode) {
            await tx.insert(rdRequirements).values({
              code: requirementCode,
              title: requirement.title,
              background: requirement.background ?? null,
              customerNeed: requirement.customerNeed ?? null,
              targetProduct: requirement.targetProduct ?? null,
              proposerId: requirement.proposerId ?? null,
              proposerName: requirement.proposerName ?? null,
              source: requirement.source ?? null,
              projectId,
              status: 'pending',
              note: requirement.note ?? null,
            });
          }

          await tx.insert(rdProjectRevisions).values({
            projectId,
            version: 1,
            changeType: 'create',
            summary: '创建项目',
            newValue: toJsonText({ code: candidate, name: dto.name }),
            operatorId: actor.userId,
            operatorName: actor.userName,
          });

          return projectId;
        });
      } catch (error) {
        if (!requestedCode && this.pgErrorCode(error) === '23505') {
          code = null;
          continue;
        }
        throw error;
      }
    }

    if (!createdId) {
      throw new ConflictException('项目编号生成冲突，请重试');
    }

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: createdId,
      objectLabel: truncate(`${code} ${dto.name}`, 200),
      action: 'create',
      fieldSummary: '新立项登记',
      newValue: toJsonText({ code, name: dto.name, domain: dto.domain, department: dto.department }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getProject(createdId);
  }

  // ============================== 更新项目 ==============================

  async updateProject(id: string, dto: UpdateProjectDto, actor: ProjectActor): Promise<ProjectDetail> {
    const current = await this.findProjectRow(id);
    const patch: Partial<typeof rdProjects.$inferInsert> = {};
    const changedLabels: string[] = [];
    const beforeValues: Record<string, unknown> = {};
    const afterValues: Record<string, unknown> = {};

    const track = (label: string, field: string, before: unknown, after: unknown): void => {
      changedLabels.push(label);
      beforeValues[field] = before;
      afterValues[field] = after;
    };

    if (dto.name !== undefined && dto.name.trim() !== current.name) {
      patch.name = dto.name.trim();
      track('名称', 'name', current.name, dto.name.trim());
    }
    if (dto.domain !== undefined && dto.domain !== current.domain) {
      patch.domain = dto.domain;
      track('领域', 'domain', current.domain, dto.domain);
    }
    if (dto.department !== undefined && dto.department !== current.department) {
      patch.department = dto.department;
      track('部门', 'department', current.department, dto.department);
    }
    if (dto.product !== undefined && (dto.product ?? null) !== current.product) {
      patch.product = dto.product ?? null;
      track('产品', 'product', current.product, dto.product ?? null);
    }
    if (dto.ownerId !== undefined && (dto.ownerId ?? null) !== current.ownerId) {
      patch.ownerId = dto.ownerId ?? null;
      track('负责人', 'ownerId', current.ownerId, dto.ownerId ?? null);
    }
    if (dto.ownerName !== undefined && (dto.ownerName ?? null) !== current.ownerName) {
      patch.ownerName = dto.ownerName ?? null;
    }
    if (dto.memberIds !== undefined) {
      const nextIds = dto.memberIds;
      if (JSON.stringify(nextIds) !== JSON.stringify(current.memberIds ?? [])) {
        patch.memberIds = nextIds;
        track('参与成员', 'memberIds', current.memberIds, nextIds);
      }
    }
    if (dto.memberNames !== undefined) {
      patch.memberNames = dto.memberNames;
    }
    if (dto.background !== undefined && (dto.background ?? null) !== current.background) {
      patch.background = dto.background ?? null;
      track('背景', 'background', current.background, dto.background ?? null);
    }
    if (dto.objective !== undefined && (dto.objective ?? null) !== current.objective) {
      patch.objective = dto.objective ?? null;
      track('目标', 'objective', current.objective, dto.objective ?? null);
    }
    if (dto.targetMetrics !== undefined && (dto.targetMetrics ?? null) !== current.targetMetrics) {
      patch.targetMetrics = dto.targetMetrics ?? null;
      track('目标指标', 'targetMetrics', current.targetMetrics, dto.targetMetrics ?? null);
    }
    if (dto.expectedOutput !== undefined && (dto.expectedOutput ?? null) !== current.expectedOutput) {
      patch.expectedOutput = dto.expectedOutput ?? null;
      track('预期成果', 'expectedOutput', current.expectedOutput, dto.expectedOutput ?? null);
    }
    if (dto.technicalRoute !== undefined && (dto.technicalRoute ?? null) !== current.technicalRoute) {
      patch.technicalRoute = dto.technicalRoute ?? null;
      track('技术路线', 'technicalRoute', current.technicalRoute, dto.technicalRoute ?? null);
    }
    if (dto.tags !== undefined && JSON.stringify(dto.tags) !== JSON.stringify(current.tags ?? [])) {
      patch.tags = dto.tags;
      track('标签', 'tags', current.tags, dto.tags);
    }
    if (dto.planStart !== undefined && (dto.planStart ?? null) !== current.planStart) {
      patch.planStart = dto.planStart ?? null;
      track('计划开始', 'planStart', current.planStart, dto.planStart ?? null);
    }
    if (dto.planEnd !== undefined && (dto.planEnd ?? null) !== current.planEnd) {
      patch.planEnd = dto.planEnd ?? null;
      track('计划结束', 'planEnd', current.planEnd, dto.planEnd ?? null);
    }
    if (dto.nextUpdateAt !== undefined && (dto.nextUpdateAt ?? null) !== current.nextUpdateAt) {
      patch.nextUpdateAt = dto.nextUpdateAt ?? null;
      track('下次更新', 'nextUpdateAt', current.nextUpdateAt, dto.nextUpdateAt ?? null);
    }
    if (dto.status !== undefined && dto.status !== current.status) {
      patch.status = dto.status;
      track('状态', 'status', current.status, dto.status);
    }
    if (dto.stage !== undefined && dto.stage !== current.stage) {
      patch.stage = dto.stage;
      track('阶段', 'stage', current.stage, dto.stage);
    }
    if (dto.progress !== undefined && dto.progress !== current.progress) {
      patch.progress = dto.progress;
      track('进度', 'progress', current.progress, dto.progress);
    }

    const hasFieldChange = changedLabels.length > 0;
    if (hasFieldChange) {
      patch.lastActivityAt = new Date();
      const updated = await this.db
        .update(rdProjects)
        .set(patch)
        .where(eq(rdProjects.id, id))
        .returning({ id: rdProjects.id });
      if (updated.length === 0) {
        throw new NotFoundException('项目不存在');
      }
    }

    if (hasFieldChange || dto.changeReason) {
      const summary = truncate(
        hasFieldChange ? `修改项目：${changedLabels.join('、')}` : `项目修订：${dto.changeReason ?? ''}`,
        200,
      );
      await this.db.insert(rdProjectRevisions).values({
        projectId: id,
        version: await this.nextRevisionVersion(id),
        changeType: 'update',
        summary,
        oldValue: hasFieldChange ? toJsonText(beforeValues) : null,
        newValue: hasFieldChange ? toJsonText(afterValues) : null,
        reason: dto.changeReason ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      });

      await writeAuditLog(this.db, {
        objectType: 'project',
        objectId: id,
        objectLabel: truncate(`${current.code} ${current.name}`, 200),
        action: 'update',
        fieldSummary: summary,
        oldValue: hasFieldChange ? toJsonText(beforeValues) : null,
        newValue: hasFieldChange ? toJsonText(afterValues) : null,
        reason: dto.changeReason ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      });
    }

    return this.getProject(id);
  }

  // ============================== 阶段与进度 ==============================

  async updateStage(id: string, dto: UpdateStageDto, actor: ProjectActor): Promise<ProjectDetail> {
    const current = await this.findProjectRow(id);
    const occurredAt = dto.occurredAt ?? todayString();
    const nextUpdateAt = dto.nextUpdateAt !== undefined ? dto.nextUpdateAt : current.nextUpdateAt;

    const updated = await this.db
      .update(rdProjects)
      .set({
        stage: dto.stage,
        progress: dto.progress,
        nextUpdateAt,
        lastActivityAt: new Date(),
      })
      .where(eq(rdProjects.id, id))
      .returning({ id: rdProjects.id });
    if (updated.length === 0) {
      throw new NotFoundException('项目不存在');
    }

    await this.db.insert(rdProgressLogs).values({
      projectId: id,
      stage: dto.stage,
      progress: dto.progress,
      occurredAt,
      content: dto.content,
      achievements: dto.achievements ?? null,
      openIssues: dto.openIssues ?? null,
      nextUpdateAt,
      isHistory: false,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    const summary = truncate(`阶段更新为${PROJECT_STAGE_LABELS[dto.stage]}（进度 ${dto.progress}%）`, 200);
    await this.db.insert(rdProjectRevisions).values({
      projectId: id,
      version: await this.nextRevisionVersion(id),
      changeType: 'stage',
      summary,
      oldValue: toJsonText({ stage: current.stage, progress: current.progress }),
      newValue: toJsonText({ stage: dto.stage, progress: dto.progress }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: id,
      objectLabel: truncate(`${current.code} ${current.name}`, 200),
      action: 'update',
      fieldSummary: summary,
      oldValue: toJsonText({ stage: current.stage, progress: current.progress }),
      newValue: toJsonText({ stage: dto.stage, progress: dto.progress }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getProject(id);
  }

  async listProgress(projectId: string): Promise<ProgressLogRecord[]> {
    await this.findProjectRow(projectId);
    const rows = await this.db
      .select()
      .from(rdProgressLogs)
      .where(eq(rdProgressLogs.projectId, projectId))
      .orderBy(desc(rdProgressLogs.occurredAt), desc(rdProgressLogs.createdAt));
    return rows.map((row) => this.mapProgress(row));
  }

  async createProgress(
    projectId: string,
    dto: CreateProgressDto,
    actor: ProjectActor,
  ): Promise<ProgressLogRecord> {
    const project = await this.findProjectRow(projectId);
    const occurredAt = dto.occurredAt ?? todayString();
    const nextUpdateAt = dto.nextUpdateAt !== undefined ? dto.nextUpdateAt : project.nextUpdateAt;

    const inserted = await this.db
      .insert(rdProgressLogs)
      .values({
        projectId,
        stage: dto.stage,
        progress: dto.progress,
        occurredAt,
        content: dto.content,
        achievements: dto.achievements ?? null,
        openIssues: dto.openIssues ?? null,
        nextUpdateAt,
        isHistory: false,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();

    const row = inserted[0];
    if (!row) {
      throw new InternalServerErrorException('进度记录写入失败');
    }

    await this.db
      .update(rdProjects)
      .set({
        stage: dto.stage,
        progress: dto.progress,
        nextUpdateAt,
        lastActivityAt: new Date(),
      })
      .where(eq(rdProjects.id, projectId));

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: projectId,
      objectLabel: truncate(`${project.code} ${project.name}`, 200),
      action: 'update',
      fieldSummary: truncate(`新增进度记录：${dto.content}`, 300),
      newValue: toJsonText({ stage: dto.stage, progress: dto.progress, occurredAt }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapProgress(row);
  }

  // ============================== 资料清单 ==============================

  async listDocSlots(projectId: string): Promise<DocSlotRecord[]> {
    await this.findProjectRow(projectId);
    const rows = await this.db
      .select()
      .from(rdProjectDocSlots)
      .where(eq(rdProjectDocSlots.projectId, projectId))
      .orderBy(rdProjectDocSlots.sortOrder);
    return rows.map((row) => this.mapDocSlot(row));
  }

  async updateDocSlot(slotId: string, dto: UpdateDocSlotDto, actor: ProjectActor): Promise<DocSlotRecord> {
    const existingRows = await this.db
      .select()
      .from(rdProjectDocSlots)
      .where(eq(rdProjectDocSlots.id, slotId))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) {
      throw new NotFoundException('资料清单项不存在');
    }

    const patch: Partial<typeof rdProjectDocSlots.$inferInsert> = {};
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.note !== undefined) patch.note = dto.note;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的资料清单字段');
    }

    const updatedRows = await this.db
      .update(rdProjectDocSlots)
      .set(patch)
      .where(eq(rdProjectDocSlots.id, slotId))
      .returning();
    const updated = updatedRows[0];
    if (!updated) {
      throw new NotFoundException('资料清单项不存在');
    }

    await this.recomputeCompleteness(existing.projectId);

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: existing.projectId,
      objectLabel: existing.name,
      action: 'update',
      fieldSummary: truncate(`资料清单：${existing.name}`, 300),
      oldValue: toJsonText({ status: existing.status, note: existing.note }),
      newValue: toJsonText({ status: updated.status, note: updated.note }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapDocSlot(updated);
  }

  // ============================== 修订记录 ==============================

  async listRevisions(projectId: string): Promise<ProjectRevisionRecord[]> {
    await this.findProjectRow(projectId);
    const rows = await this.db
      .select()
      .from(rdProjectRevisions)
      .where(eq(rdProjectRevisions.projectId, projectId))
      .orderBy(desc(rdProjectRevisions.version), desc(rdProjectRevisions.createdAt));
    return rows.map((row) => this.mapRevision(row));
  }

  async createRevision(
    projectId: string,
    dto: CreateRevisionDto,
    actor: ProjectActor,
  ): Promise<ProjectRevisionRecord> {
    const project = await this.findProjectRow(projectId);
    const inserted = await this.db
      .insert(rdProjectRevisions)
      .values({
        projectId,
        version: await this.nextRevisionVersion(projectId),
        changeType: dto.changeType,
        summary: truncate(dto.summary, 200),
        oldValue: dto.oldValue ?? null,
        newValue: dto.newValue ?? null,
        reason: dto.reason ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();

    const row = inserted[0];
    if (!row) {
      throw new InternalServerErrorException('修订记录写入失败');
    }

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: projectId,
      objectLabel: truncate(`${project.code} ${project.name}`, 200),
      action: 'update',
      fieldSummary: truncate(`项目修订：${dto.summary}`, 300),
      newValue: dto.newValue ?? null,
      reason: dto.reason ?? null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapRevision(row);
  }

  // ============================== 问题 ==============================

  async listIssues(projectId: string): Promise<IssueRecord[]> {
    await this.findProjectRow(projectId);
    const rows = await this.db
      .select()
      .from(rdIssues)
      .where(eq(rdIssues.projectId, projectId))
      .orderBy(desc(rdIssues.createdAt));
    return rows.map((row) => this.mapIssue(row));
  }

  async createIssue(projectId: string, dto: CreateIssueDto, actor: ProjectActor): Promise<IssueRecord> {
    const project = await this.findProjectRow(projectId);
    const inserted = await this.db
      .insert(rdIssues)
      .values({
        projectId,
        title: dto.title,
        description: dto.description ?? null,
        cause: dto.cause ?? null,
        action: dto.action ?? null,
        result: dto.result ?? null,
        status: 'open',
        relatedType: dto.relatedType ?? null,
        relatedId: dto.relatedId ?? null,
        relatedLabel: dto.relatedLabel ?? null,
        occurredAt: dto.occurredAt ?? todayString(),
        isHistory: false,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning();

    const row = inserted[0];
    if (!row) {
      throw new InternalServerErrorException('问题记录写入失败');
    }

    await this.db
      .update(rdProjects)
      .set({ lastActivityAt: new Date() })
      .where(eq(rdProjects.id, projectId));

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: projectId,
      objectLabel: truncate(`${project.code} ${project.name}`, 200),
      action: 'update',
      fieldSummary: truncate(`新增问题：${dto.title}`, 300),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapIssue(row);
  }

  async updateIssue(issueId: string, dto: UpdateIssueDto, actor: ProjectActor): Promise<IssueRecord> {
    const existingRows = await this.db.select().from(rdIssues).where(eq(rdIssues.id, issueId)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      throw new NotFoundException('问题记录不存在');
    }

    const patch: Partial<typeof rdIssues.$inferInsert> = {};
    if (dto.status !== undefined) {
      patch.status = dto.status;
      if (dto.status === 'resolved' && !existing.resolvedAt) {
        patch.resolvedAt = todayString();
      }
      if (dto.status === 'open') {
        patch.resolvedAt = null;
      }
    }
    if (dto.result !== undefined) patch.result = dto.result;
    if (dto.action !== undefined) patch.action = dto.action;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有问题记录需要更新的字段');
    }

    const updatedRows = await this.db
      .update(rdIssues)
      .set(patch)
      .where(eq(rdIssues.id, issueId))
      .returning();
    const updated = updatedRows[0];
    if (!updated) {
      throw new NotFoundException('问题记录不存在');
    }

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: existing.projectId,
      objectLabel: existing.title,
      action: 'update',
      fieldSummary: truncate(`问题更新：${existing.title}`, 300),
      oldValue: toJsonText({ status: existing.status, result: existing.result }),
      newValue: toJsonText({ status: updated.status, result: updated.result }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapIssue(updated);
  }

  // ============================== 在研项目导入 ==============================

  async importProject(dto: ImportProjectDto, actor: ProjectActor): Promise<ProjectDetail> {
    const requestedCode = dto.code?.trim() ? dto.code.trim() : null;
    if (requestedCode) {
      await this.assertCodeAvailable(requestedCode);
    }
    const settingLaunchDate = await this.getSettingValue('launch_date');
    const launchDate = dto.launchDate ?? settingLaunchDate;
    const importDate = todayString();
    const actualStartUnknown = dto.actualStartUnknown === true;
    const actualStart = actualStartUnknown ? '不详' : (dto.actualStart ?? null);

    const uploadedCategories = new Set<FileCategory>();
    if (dto.solution) uploadedCategories.add('process');
    if (dto.results) uploadedCategories.add('performance');
    if (dto.reports) uploadedCategories.add('inspection');
    const applicableCount = DOC_SLOT_TEMPLATE.length;

    let code: string | null = requestedCode;
    let createdId: string | null = null;

    for (let attempt = 0; attempt < CODE_RETRY_LIMIT && !createdId; attempt += 1) {
      const candidate = code ?? (await this.nextProjectCode());
      code = candidate;
      try {
        createdId = await this.db.transaction(async (tx) => {
          const projectId = randomUUID();
          await tx.insert(rdProjects).values({
            id: projectId,
            code: candidate,
            name: dto.name.trim(),
            flowType: 'ongoing',
            domain: dto.domain,
            department: dto.department,
            product: dto.product ?? null,
            ownerId: dto.ownerId ?? null,
            ownerName: dto.ownerName ?? null,
            objective: dto.objective,
            targetMetrics: dto.targetMetrics ?? null,
            tags: dto.tags ?? [],
            stage: dto.stage,
            status: 'active',
            progress: 30,
            actualStart,
            actualStartUnknown,
            importDate,
            launchDate,
            baselineCompleted: dto.completedWork,
            baselineSolution: dto.solution ?? null,
            baselineResults: dto.results ?? null,
            baselineReports: dto.reports ?? null,
            baselineIssues: dto.unresolved ?? null,
            baselineNextPlan: dto.nextPlan,
            baselineNote: dto.note ?? null,
            baselineEnteredBy: actor.userName,
            baselineEnteredAt: new Date(),
            completeness: Math.round((uploadedCategories.size / applicableCount) * 100),
            lastActivityAt: new Date(),
          });

          await tx.insert(rdProjectDocSlots).values(
            DOC_SLOT_TEMPLATE.map((slot, index) => ({
              projectId,
              category: slot.category,
              name: slot.name,
              status: uploadedCategories.has(slot.category) ? 'uploaded' : 'pending',
              sortOrder: index + 1,
            })),
          );

          await tx.insert(rdProjectRevisions).values({
            projectId,
            version: 1,
            changeType: 'import',
            summary: '在研项目基线导入',
            newValue: toJsonText({
              code: candidate,
              name: dto.name,
              stage: dto.stage,
              actualStart: actualStart ?? '',
              completedWork: dto.completedWork,
            }),
            operatorId: actor.userId,
            operatorName: actor.userName,
          });

          return projectId;
        });
      } catch (error) {
        if (!requestedCode && this.pgErrorCode(error) === '23505') {
          code = null;
          continue;
        }
        throw error;
      }
    }

    if (!createdId) {
      throw new ConflictException('项目编号生成冲突，请重试');
    }

    await writeAuditLog(this.db, {
      objectType: 'project',
      objectId: createdId,
      objectLabel: truncate(`${code} ${dto.name}`, 200),
      action: 'create',
      fieldSummary: '在研项目基线导入',
      newValue: toJsonText({
        code,
        name: dto.name,
        stage: dto.stage,
        actualStart: actualStart ?? '',
        baselineCompleted: dto.completedWork,
      }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getProject(createdId);
  }

  // ============================== 需求登记 ==============================

  async listRequirements(query: RequirementListQueryDto): Promise<PageResult<RequirementRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const conditions: SQL[] = [];
    const keyword = query.keyword?.trim();
    if (keyword) {
      const like = `%${keyword}%`;
      const keywordCondition = or(
        ilike(rdRequirements.code, like),
        ilike(rdRequirements.title, like),
        ilike(rdRequirements.customerNeed, like),
        ilike(rdRequirements.targetProduct, like),
      );
      if (keywordCondition) conditions.push(keywordCondition);
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const totalRows = await this.db.select({ total: count() }).from(rdRequirements).where(where);
    const total = Number(totalRows[0]?.total ?? 0);

    const rows = await this.db
      .select({ requirement: rdRequirements, projectName: rdProjects.name })
      .from(rdRequirements)
      .leftJoin(rdProjects, eq(rdRequirements.projectId, rdProjects.id))
      .where(where)
      .orderBy(desc(rdRequirements.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return {
      items: rows.map((row) => this.mapRequirement(row.requirement, row.projectName)),
      total,
      page,
      pageSize,
    };
  }

  async createRequirement(dto: CreateRequirementDto, actor: ProjectActor): Promise<RequirementRecord> {
    let projectName: string | null = null;
    if (dto.projectId) {
      projectName = await this.requireProjectName(dto.projectId);
    }

    const inserted = await this.db
      .insert(rdRequirements)
      .values({
        code: await this.nextRequirementCode(),
        title: dto.title,
        background: dto.background ?? null,
        customerNeed: dto.customerNeed ?? null,
        targetProduct: dto.targetProduct ?? null,
        proposerId: dto.proposerId ?? null,
        proposerName: dto.proposerName ?? null,
        source: dto.source ?? null,
        projectId: dto.projectId ?? null,
        status: 'pending',
        note: dto.note ?? null,
      })
      .returning();

    const row = inserted[0];
    if (!row) {
      throw new InternalServerErrorException('需求登记失败');
    }

    await writeAuditLog(this.db, {
      objectType: 'requirement',
      objectId: row.id,
      objectLabel: truncate(`${row.code} ${row.title}`, 200),
      action: 'create',
      newValue: toJsonText({ code: row.code, title: row.title }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapRequirement(row, projectName);
  }

  // ============================== 年度计划 ==============================

  async listPlans(query: PlanListQueryDto): Promise<PageResult<PlanRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const conditions: SQL[] = [];
    if (query.year) conditions.push(eq(rdPlans.planYear, query.year));
    if (query.department) conditions.push(eq(rdPlans.department, query.department));
    const keyword = query.keyword?.trim();
    if (keyword) {
      const like = `%${keyword}%`;
      const keywordCondition = or(ilike(rdPlans.topic, like), ilike(rdPlans.objective, like));
      if (keywordCondition) conditions.push(keywordCondition);
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const totalRows = await this.db.select({ total: count() }).from(rdPlans).where(where);
    const total = Number(totalRows[0]?.total ?? 0);

    const rows = await this.db
      .select({ plan: rdPlans, projectName: rdProjects.name, projectCode: rdProjects.code })
      .from(rdPlans)
      .leftJoin(rdProjects, eq(rdPlans.projectId, rdProjects.id))
      .where(where)
      .orderBy(desc(rdPlans.planYear), desc(rdPlans.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return {
      items: rows.map((row) => this.mapPlan(row.plan, row.projectName, row.projectCode)),
      total,
      page,
      pageSize,
    };
  }

  async createPlan(dto: CreatePlanDto, actor: ProjectActor): Promise<PlanRecord> {
    let projectName: string | null = null;
    let projectCode: string | null = null;
    if (dto.projectId) {
      const project = await this.findProjectRow(dto.projectId);
      projectName = project.name;
      projectCode = project.code;
    }

    const inserted = await this.db
      .insert(rdPlans)
      .values({
        planYear: dto.planYear,
        department: dto.department,
        topic: dto.topic,
        objective: dto.objective ?? null,
        ownerId: dto.ownerId ?? null,
        ownerName: dto.ownerName ?? null,
        dueDate: dto.dueDate ?? null,
        projectId: dto.projectId ?? null,
        status: dto.status ?? 'planned',
        note: dto.note ?? null,
      })
      .returning();

    const row = inserted[0];
    if (!row) {
      throw new InternalServerErrorException('年度计划写入失败');
    }

    await writeAuditLog(this.db, {
      objectType: 'plan',
      objectId: row.id,
      objectLabel: truncate(`${row.planYear} ${row.topic}`, 200),
      action: 'create',
      newValue: toJsonText({ planYear: row.planYear, topic: row.topic, status: row.status }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapPlan(row, projectName, projectCode);
  }

  async updatePlan(id: string, dto: UpdatePlanDto, actor: ProjectActor): Promise<PlanRecord> {
    const existingRows = await this.db.select().from(rdPlans).where(eq(rdPlans.id, id)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      throw new NotFoundException('年度计划不存在');
    }

    const patch: Partial<typeof rdPlans.$inferInsert> = {};
    if (dto.planYear !== undefined) patch.planYear = dto.planYear;
    if (dto.department !== undefined) patch.department = dto.department;
    if (dto.topic !== undefined) patch.topic = dto.topic;
    if (dto.objective !== undefined) patch.objective = dto.objective;
    if (dto.ownerId !== undefined) patch.ownerId = dto.ownerId ?? null;
    if (dto.ownerName !== undefined) patch.ownerName = dto.ownerName ?? null;
    if (dto.dueDate !== undefined) patch.dueDate = dto.dueDate ?? null;
    if (dto.projectId !== undefined) patch.projectId = dto.projectId ?? null;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.note !== undefined) patch.note = dto.note;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的计划字段');
    }

    const updatedRows = await this.db.update(rdPlans).set(patch).where(eq(rdPlans.id, id)).returning();
    const updated = updatedRows[0];
    if (!updated) {
      throw new NotFoundException('年度计划不存在');
    }

    let projectName: string | null = null;
    let projectCode: string | null = null;
    if (updated.projectId) {
      const projectRows = await this.db
        .select({ name: rdProjects.name, code: rdProjects.code })
        .from(rdProjects)
        .where(eq(rdProjects.id, updated.projectId))
        .limit(1);
      projectName = projectRows[0]?.name ?? null;
      projectCode = projectRows[0]?.code ?? null;
    }

    await writeAuditLog(this.db, {
      objectType: 'plan',
      objectId: id,
      objectLabel: truncate(`${updated.planYear} ${updated.topic}`, 200),
      action: 'update',
      fieldSummary: truncate(`年度计划更新：${updated.topic}`, 300),
      oldValue: toJsonText({ status: existing.status, projectId: existing.projectId }),
      newValue: toJsonText({ status: updated.status, projectId: updated.projectId }),
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.mapPlan(updated, projectName, projectCode);
  }

  // ============================== 内部工具 ==============================

  private buildScopeConditions(scope: {
    department?: string;
    domain?: ProjectDomain;
    ownerId?: string;
    year?: number;
    flowType?: ProjectFlowType;
    status?: ProjectStatus;
  }): SQL[] {
    const conditions: SQL[] = [];
    if (scope.department) conditions.push(eq(rdProjects.department, scope.department));
    if (scope.domain) conditions.push(eq(rdProjects.domain, scope.domain));
    if (scope.ownerId) conditions.push(eq(rdProjects.ownerId, scope.ownerId));
    if (scope.flowType) conditions.push(eq(rdProjects.flowType, scope.flowType));
    if (scope.status) conditions.push(eq(rdProjects.status, scope.status));
    if (scope.year) {
      const year = scope.year;
      const yearPrefix = `${year}%`;
      const yearStart = `${year}-01-01`;
      const yearEnd = `${year}-12-31`;
      const yearCondition = or(
        sql`${rdProjects.actualStart} like ${yearPrefix}`,
        sql`extract(year from ${rdProjects.planStart}) = ${year}`,
        sql`extract(year from ${rdProjects.importDate}) = ${year}`,
        and(
          isNotNull(rdProjects.planStart),
          isNotNull(rdProjects.planEnd),
          lte(rdProjects.planStart, yearEnd),
          gte(rdProjects.planEnd, yearStart),
        ),
      );
      if (yearCondition) conditions.push(yearCondition);
    }
    return conditions;
  }

  private async projectCounts(ids: string[]): Promise<Map<string, ProjectCounts>> {
    const result = new Map<string, ProjectCounts>();
    if (ids.length === 0) return result;
    ids.forEach((id) => result.set(id, { openIssues: 0, experimentCount: 0, fileCount: 0 }));

    const [issueRows, experimentRows, fileRows] = await Promise.all([
      this.db
        .select({ projectId: rdIssues.projectId, value: count() })
        .from(rdIssues)
        .where(and(inArray(rdIssues.projectId, ids), eq(rdIssues.status, 'open')))
        .groupBy(rdIssues.projectId),
      this.db
        .select({ projectId: rdExperiments.projectId, value: count() })
        .from(rdExperiments)
        .where(inArray(rdExperiments.projectId, ids))
        .groupBy(rdExperiments.projectId),
      this.db
        .select({ projectId: rdFiles.projectId, value: count() })
        .from(rdFiles)
        .where(and(inArray(rdFiles.projectId, ids), isNotNull(rdFiles.projectId)))
        .groupBy(rdFiles.projectId),
    ]);

    issueRows.forEach((row) => {
      const target = result.get(row.projectId);
      if (target) target.openIssues = Number(row.value);
    });
    experimentRows.forEach((row) => {
      const target = result.get(row.projectId);
      if (target) target.experimentCount = Number(row.value);
    });
    fileRows.forEach((row) => {
      if (!row.projectId) return;
      const target = result.get(row.projectId);
      if (target) target.fileCount = Number(row.value);
    });

    return result;
  }

  private async ownerFileCounts(ownerType: string, ownerIds: string[]): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (ownerIds.length === 0) return result;
    const rows = await this.db
      .select({ ownerId: rdFiles.ownerId, value: count() })
      .from(rdFiles)
      .where(and(eq(rdFiles.ownerType, ownerType), inArray(rdFiles.ownerId, ownerIds)))
      .groupBy(rdFiles.ownerId);
    rows.forEach((row) => {
      if (row.ownerId) result.set(row.ownerId, Number(row.value));
    });
    return result;
  }

  private async projectPendingSlotCounts(ids: string[]): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (ids.length === 0) return result;
    const rows = await this.db
      .select({ projectId: rdProjectDocSlots.projectId, value: count() })
      .from(rdProjectDocSlots)
      .where(and(inArray(rdProjectDocSlots.projectId, ids), eq(rdProjectDocSlots.status, 'pending')))
      .groupBy(rdProjectDocSlots.projectId);
    rows.forEach((row) => result.set(row.projectId, Number(row.value)));
    return result;
  }

  private async planStats(
    year?: number,
  ): Promise<{ planYear: number; planned: number; linked: number; done: number }[]> {
    const conditions: SQL[] = [];
    if (year) conditions.push(eq(rdPlans.planYear, year));
    const rows = await this.db
      .select({
        planYear: rdPlans.planYear,
        planned: count(),
        linked: sql<number>`count(${rdPlans.projectId})`,
        done: sql<number>`count(*) filter (where ${rdPlans.status} = 'done')`,
      })
      .from(rdPlans)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(rdPlans.planYear)
      .orderBy(desc(rdPlans.planYear))
      .limit(6);

    return rows.map((row) => ({
      planYear: row.planYear,
      planned: Number(row.planned),
      linked: Number(row.linked),
      done: Number(row.done),
    }));
  }

  private async recomputeCompleteness(projectId: string): Promise<void> {
    const rows = await this.db
      .select({ status: rdProjectDocSlots.status })
      .from(rdProjectDocSlots)
      .where(eq(rdProjectDocSlots.projectId, projectId));
    const applicable = rows.filter((row) => row.status !== 'na').length;
    const uploaded = rows.filter((row) => row.status === 'uploaded').length;
    const completeness = applicable === 0 ? 0 : Math.round((uploaded / applicable) * 100);
    await this.db.update(rdProjects).set({ completeness }).where(eq(rdProjects.id, projectId));
  }

  private async nextRevisionVersion(projectId: string): Promise<number> {
    const rows = await this.db
      .select({ version: rdProjectRevisions.version })
      .from(rdProjectRevisions)
      .where(eq(rdProjectRevisions.projectId, projectId))
      .orderBy(desc(rdProjectRevisions.version))
      .limit(1);
    return (rows[0]?.version ?? 0) + 1;
  }

  private async nextProjectCode(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `RD-${year}-`;
    const rows = await this.db
      .select({ code: rdProjects.code })
      .from(rdProjects)
      .where(ilike(rdProjects.code, `${prefix}%`))
      .orderBy(desc(rdProjects.code))
      .limit(1);
    const lastCode = rows[0]?.code;
    const lastSeq = lastCode ? Number(lastCode.slice(prefix.length)) : 0;
    const nextSeq = Number.isFinite(lastSeq) ? lastSeq + 1 : 1;
    return `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  private async nextRequirementCode(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `REQ-${year}-`;
    const rows = await this.db
      .select({ code: rdRequirements.code })
      .from(rdRequirements)
      .where(ilike(rdRequirements.code, `${prefix}%`))
      .orderBy(desc(rdRequirements.code))
      .limit(1);
    const lastCode = rows[0]?.code;
    const lastSeq = lastCode ? Number(lastCode.slice(prefix.length)) : 0;
    const nextSeq = Number.isFinite(lastSeq) ? lastSeq + 1 : 1;
    return `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  private async assertCodeAvailable(code: string): Promise<void> {
    const rows = await this.db.select({ id: rdProjects.id }).from(rdProjects).where(eq(rdProjects.code, code)).limit(1);
    if (rows.length > 0) {
      throw new ConflictException(`项目编号 ${code} 已存在`);
    }
  }

  private async getSettingValue(key: string): Promise<string | null> {
    const rows = await this.db
      .select({ value: rdSettings.settingValue })
      .from(rdSettings)
      .where(eq(rdSettings.settingKey, key))
      .limit(1);
    return rows[0]?.value ?? null;
  }

  private async getStaleDays(): Promise<number> {
    const value = await this.getSettingValue('reminder_stale_days');
    if (!value) return DEFAULT_STALE_DAYS;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_STALE_DAYS;
  }

  private async findProjectRow(id: string): Promise<ProjectRow> {
    const rows = await this.db.select().from(rdProjects).where(eq(rdProjects.id, id)).limit(1);
    const row = rows[0];
    if (!row) {
      throw new NotFoundException('项目不存在');
    }
    return row;
  }

  private async requireProjectName(id: string): Promise<string> {
    const project = await this.findProjectRow(id);
    return project.name;
  }

  private pgErrorCode(error: unknown): string | undefined {
    let current: unknown = error;
    for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth += 1) {
      const code = (current as { code?: unknown }).code;
      if (typeof code === 'string') return code;
      current = (current as { cause?: unknown }).cause;
    }
    return undefined;
  }

  // ============================== 映射 ==============================

  private mapProject(row: ProjectRow, counts: ProjectCounts): ProjectRecord {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      flowType: isProjectFlowType(row.flowType) ? row.flowType : pickEnum(PROJECT_FLOW_TYPES, row.flowType, 'new'),
      domain: isProjectDomain(row.domain) ? row.domain : pickEnum(PROJECT_DOMAINS, row.domain, 'other'),
      department: row.department,
      product: row.product,
      ownerId: row.ownerId,
      ownerName: row.ownerName,
      memberIds: row.memberIds ?? [],
      memberNames: row.memberNames ?? [],
      background: row.background,
      objective: row.objective,
      targetMetrics: row.targetMetrics,
      expectedOutput: row.expectedOutput,
      technicalRoute: row.technicalRoute,
      tags: row.tags ?? [],
      stage: isProjectStage(row.stage) ? row.stage : pickEnum(PROJECT_STAGES, row.stage, 'initiation'),
      status: isProjectStatus(row.status) ? row.status : pickEnum(PROJECT_STATUSES, row.status, 'active'),
      progress: row.progress,
      planStart: row.planStart,
      planEnd: row.planEnd,
      actualStart: row.actualStart,
      actualStartUnknown: row.actualStartUnknown,
      importDate: row.importDate,
      launchDate: row.launchDate,
      closedAt: row.closedAt,
      nextUpdateAt: row.nextUpdateAt,
      planIds: row.planIds ?? [],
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
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      isDemo: row.isDemo,
      openIssues: counts.openIssues,
      experimentCount: counts.experimentCount,
      fileCount: counts.fileCount,
    };
  }

  private mapDocSlot(row: DocSlotRow): DocSlotRecord {
    return {
      id: row.id,
      projectId: row.projectId,
      category: isFileCategory(row.category) ? row.category : 'other',
      name: row.name,
      status: pickEnum(SLOT_STATUSES, row.status, 'pending'),
      note: row.note,
      sortOrder: row.sortOrder,
    };
  }

  private mapRevision(row: RevisionRow): ProjectRevisionRecord {
    return {
      id: row.id,
      projectId: row.projectId,
      version: row.version,
      changeType: row.changeType,
      summary: row.summary,
      oldValue: row.oldValue,
      newValue: row.newValue,
      reason: row.reason,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private mapProgress(row: ProgressRow): ProgressLogRecord {
    return {
      id: row.id,
      projectId: row.projectId,
      stage: isProjectStage(row.stage) ? row.stage : pickEnum(PROJECT_STAGES, row.stage, 'initiation'),
      progress: row.progress,
      occurredAt: row.occurredAt,
      content: row.content,
      achievements: row.achievements,
      openIssues: row.openIssues,
      nextUpdateAt: row.nextUpdateAt,
      isHistory: row.isHistory,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private mapIssue(row: IssueRow): IssueRecord {
    return {
      id: row.id,
      projectId: row.projectId,
      title: row.title,
      description: row.description,
      cause: row.cause,
      action: row.action,
      result: row.result,
      status: pickEnum(ISSUE_STATUSES, row.status, 'open'),
      relatedType: row.relatedType,
      relatedId: row.relatedId,
      relatedLabel: row.relatedLabel,
      occurredAt: row.occurredAt,
      resolvedAt: row.resolvedAt,
      isHistory: row.isHistory,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private mapRequirement(row: RequirementRow, projectName: string | null): RequirementRecord {
    return {
      id: row.id,
      code: row.code,
      title: row.title,
      background: row.background,
      customerNeed: row.customerNeed,
      targetProduct: row.targetProduct,
      proposerId: row.proposerId,
      proposerName: row.proposerName,
      source: row.source,
      projectId: row.projectId,
      projectName,
      status: row.status,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private mapPlan(row: PlanRow, projectName: string | null, projectCode: string | null): PlanRecord {
    return {
      id: row.id,
      planYear: row.planYear,
      department: row.department,
      topic: row.topic,
      objective: row.objective,
      ownerId: row.ownerId,
      ownerName: row.ownerName,
      dueDate: row.dueDate,
      projectId: row.projectId,
      projectName,
      projectCode,
      status: pickEnum(PLAN_STATUSES, row.status, 'planned'),
      note: row.note,
      createdAt: row.createdAt.toISOString(),
      isDemo: row.isDemo,
    };
  }

  private mapFile(row: FileRow): FileRecord {
    return {
      id: row.id,
      projectId: row.projectId,
      ownerType: row.ownerType,
      ownerId: row.ownerId,
      ownerLabel: row.ownerLabel,
      category: isFileCategory(row.category) ? row.category : 'other',
      stage: row.stage,
      name: row.name,
      size: row.size,
      mime: row.mime,
      ext: row.ext,
      url: row.url,
      bucketId: row.bucketId,
      filePath: row.filePath,
      fileStatus: isFileStatus(row.fileStatus) ? row.fileStatus : 'provided',
      note: row.note,
      actualDate: row.actualDate,
      period: row.period,
      source: row.source,
      uploaderId: row.uploaderId,
      uploaderName: row.uploaderName,
      uploadedAt: row.uploadedAt.toISOString(),
      checksum: row.checksum,
      version: row.version,
      isHistory: row.isHistory,
      isDemo: row.isDemo,
    };
  }

  private mapExperiment(
    row: ExperimentRow,
    projectName: string | null,
    projectCode: string | null,
    fileCount: number,
  ): ExperimentRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectCode,
      projectName,
      stage: isProjectStage(row.stage) ? row.stage : pickEnum(PROJECT_STAGES, row.stage, 'experiment'),
      title: row.title,
      templateId: row.templateId,
      templateName: row.templateName,
      templateVersion: row.templateVersion,
      templateFields: asMetricFields(row.templateFields),
      experimenterId: row.experimenterId,
      experimenterName: row.experimenterName,
      occurredAt: row.occurredAt,
      location: row.location,
      purpose: row.purpose,
      plannedSteps: row.plannedSteps,
      environment: row.environment,
      equipment: row.equipment,
      sampleCodes: row.sampleCodes ?? [],
      batchNo: row.batchNo,
      solutionId: row.solutionId,
      solutionVersion: row.solutionVersion,
      materialBatch: row.materialBatch,
      dataSource: pickEnum(EXPERIMENT_DATA_SOURCES, row.dataSource, 'manual'),
      observations: row.observations,
      calculated: row.calculated,
      conclusion: row.conclusion,
      reachedTarget: pickEnum(TARGET_RESULTS, row.reachedTarget, 'unknown'),
      failureReason: row.failureReason,
      anomaly: row.anomaly,
      improvement: row.improvement,
      fileNote: row.fileNote,
      status: pickEnum(EXPERIMENT_STATUSES, row.status, 'draft'),
      parentExperimentId: row.parentExperimentId,
      version: row.version,
      isHistory: row.isHistory,
      submittedAt: toIsoString(row.submittedAt),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      isDemo: row.isDemo,
      fileCount,
    };
  }

  private mapArchive(
    row: ArchiveRow,
    projectName: string | null,
    projectCode: string | null,
    fileCount: number,
  ): ArchiveRecord {
    return {
      id: row.id,
      projectId: row.projectId,
      projectCode,
      projectName,
      archiveNo: row.archiveNo,
      title: row.title,
      conclusion: row.conclusion,
      maturity: row.maturity,
      resultVersion: row.resultVersion,
      unresolved: row.unresolved,
      closedAt: row.closedAt,
      reportNote: row.reportNote,
      status: pickEnum(ARCHIVE_STATUSES, row.status, 'draft'),
      archiveCategory: row.archiveCategory,
      ipInfo: row.ipInfo,
      commercialStatus: row.commercialStatus,
      operatorId: row.operatorId,
      operatorName: row.operatorName,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
      fileCount,
    };
  }

  private mapInspection(row: InspectionRow, projectName: string | null): InspectionRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      sampleCode: row.sampleCode,
      agency: row.agency,
      agencyQualification: row.agencyQualification,
      sentAt: row.sentAt,
      standard: row.standard,
      requirement: row.requirement,
      expectedAt: row.expectedAt,
      fee: row.fee,
      handlerId: row.handlerId,
      handlerName: row.handlerName,
      reportNo: row.reportNo,
      issuer: row.issuer,
      reportDate: row.reportDate,
      reportValues: asInspectionValues(row.reportValues),
      conclusion: pickEnum(QUALIFIED_RESULTS, row.conclusion, 'pending'),
      rectification: row.rectification,
      reinspectionOf: row.reinspectionOf,
      reportNote: row.reportNote,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
    };
  }

  // ============================== 时间线 ==============================

  private progressTimelineItem(row: ProgressRow): ProjectTimelineItem {
    const stage = isProjectStage(row.stage) ? row.stage : 'initiation';
    return {
      id: row.id,
      kind: 'progress',
      title: `阶段进度：${PROJECT_STAGE_LABELS[stage]} ${row.progress}%`,
      detail: row.content,
      occurredAt: row.occurredAt,
      systemAt: row.createdAt.toISOString(),
      isHistory: row.isHistory,
      actorName: row.operatorName,
      linkType: 'progress',
      linkId: row.id,
    };
  }

  private experimentTimelineItem(experiment: ExperimentRecord): ProjectTimelineItem {
    return {
      id: experiment.id,
      kind: 'experiment',
      title: `实验记录 ${experiment.code}`,
      detail: experiment.conclusion ?? experiment.title,
      occurredAt: experiment.occurredAt,
      systemAt: experiment.createdAt,
      isHistory: experiment.isHistory,
      actorName: experiment.experimenterName,
      linkType: 'experiment',
      linkId: experiment.id,
    };
  }

  private buildTimeline(params: {
    project: ProjectRow;
    progressLogs: ProgressLogRecord[];
    experiments: ExperimentRecord[];
    revisions: ProjectRevisionRecord[];
    files: FileRecord[];
    validations: (typeof rdValidations.$inferSelect)[];
    pilots: (typeof rdPilots.$inferSelect)[];
    inspections: InspectionRow[];
    applications: (typeof rdApplications.$inferSelect)[];
  }): ProjectTimelineItem[] {
    const items: ProjectTimelineItem[] = [];
    const { project } = params;

    if (project.flowType === 'ongoing' || project.baselineEnteredAt) {
      items.push({
        id: `baseline-${project.id}`,
        kind: 'baseline',
        title: '在研项目基线',
        detail: project.baselineCompleted,
        occurredAt: project.actualStart && project.actualStart !== '不详' ? project.actualStart : null,
        systemAt: toIsoString(project.baselineEnteredAt),
        isHistory: true,
        actorName: project.baselineEnteredBy,
        linkType: 'project',
        linkId: project.id,
      });
    }

    params.progressLogs.forEach((log) => items.push(this.progressTimelineItemFromRecord(log)));
    params.experiments.forEach((experiment) => items.push(this.experimentTimelineItem(experiment)));

    params.validations.forEach((row) => {
      items.push({
        id: row.id,
        kind: 'validation',
        title: `内部验证 ${row.code}`,
        detail: row.measuredValue ? `实测 ${row.measuredValue}${row.unit ?? ''}` : row.plan,
        occurredAt: row.testedAt,
        systemAt: row.createdAt.toISOString(),
        isHistory: false,
        actorName: row.testerName,
        linkType: 'validation',
        linkId: row.id,
      });
    });

    params.pilots.forEach((row) => {
      items.push({
        id: row.id,
        kind: 'pilot',
        title: `中试 ${row.code}`,
        detail: row.outputBatch ? `产出批次 ${row.outputBatch}` : row.scale,
        occurredAt: row.pilotDate,
        systemAt: row.createdAt.toISOString(),
        isHistory: false,
        actorName: null,
        linkType: 'pilot',
        linkId: row.id,
      });
    });

    params.inspections.forEach((row) => {
      items.push({
        id: row.id,
        kind: 'inspection',
        title: `第三方检测 ${row.code}`,
        detail: row.agency,
        occurredAt: row.reportDate ?? row.sentAt,
        systemAt: row.createdAt.toISOString(),
        isHistory: false,
        actorName: row.handlerName,
        linkType: 'inspection',
        linkId: row.id,
      });
    });

    params.applications.forEach((row) => {
      items.push({
        id: row.id,
        kind: 'application',
        title: `客户试用 ${row.code}`,
        detail: row.customer,
        occurredAt: row.appliedAt,
        systemAt: row.createdAt.toISOString(),
        isHistory: false,
        actorName: row.handlerName,
        linkType: 'application',
        linkId: row.id,
      });
    });

    params.files.forEach((file) => {
      items.push({
        id: file.id,
        kind: 'file',
        title: `附件上传 ${file.name}`,
        detail: file.note,
        occurredAt: file.actualDate,
        systemAt: file.uploadedAt,
        isHistory: file.isHistory,
        actorName: file.uploaderName,
        linkType: 'file',
        linkId: file.id,
      });
    });

    params.revisions.forEach((revision) => {
      items.push({
        id: revision.id,
        kind: 'revision',
        title: `修订 v${revision.version}：${revision.summary}`,
        detail: revision.reason,
        occurredAt: null,
        systemAt: revision.createdAt,
        isHistory: false,
        actorName: revision.operatorName,
        linkType: 'revision',
        linkId: revision.id,
      });
    });

    return items.sort((a, b) =>
      normalizeTimelineAt(b.occurredAt ?? b.systemAt).localeCompare(
        normalizeTimelineAt(a.occurredAt ?? a.systemAt),
      ),
    );
  }

  private progressTimelineItemFromRecord(log: ProgressLogRecord): ProjectTimelineItem {
    return {
      id: log.id,
      kind: 'progress',
      title: `阶段进度：${PROJECT_STAGE_LABELS[log.stage]} ${log.progress}%`,
      detail: log.content,
      occurredAt: log.occurredAt,
      systemAt: log.createdAt,
      isHistory: log.isHistory,
      actorName: log.operatorName,
      linkType: 'progress',
      linkId: log.id,
    };
  }
}
