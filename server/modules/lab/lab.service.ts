import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SQL } from 'drizzle-orm';
import { and, asc, desc, eq, gte, ilike, inArray, like, lte, or, sql } from 'drizzle-orm';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import {
  rdApplications,
  rdExperimentRevisions,
  rdExperiments,
  rdFiles,
  rdInspections,
  rdMaterials,
  rdPilots,
  rdProjects,
  rdSampleEvents,
  rdSamples,
  rdSolutions,
  rdTemplates,
  rdValidations,
} from '@server/database/schema';
import { toIsoString, writeAuditLog } from '@server/common/rd-audit';
import {
  EXPERIMENT_DATA_SOURCES,
  EXPERIMENT_STATUSES,
  PROJECT_DOMAINS,
  PROJECT_STAGE_LABELS,
  QUALIFIED_RESULTS,
  SAMPLE_EVENT_LABELS,
  SAMPLE_EVENT_TYPES,
  SAMPLE_STATUSES,
  TARGET_RESULTS,
  TEMPLATE_CATEGORIES,
  isProjectStage,
} from '@shared/api.interface';
import type {
  ApplicationRecord,
  ExperimentDataSource,
  ExperimentDiff,
  ExperimentDiffItem,
  ExperimentMetricField,
  ExperimentRecord,
  ExperimentRevisionRecord,
  ExperimentStatus,
  InspectionRecord,
  InspectionValue,
  MaterialRecord,
  PageResult,
  PilotRecord,
  ProjectDomain,
  ProjectStage,
  QualifiedResult,
  SampleDetail,
  SampleEventRecord,
  SampleEventType,
  SampleRecord,
  SampleStatus,
  SampleTraceItem,
  SolutionRecord,
  TargetResult,
  TemplateCategory,
  TemplateField,
  TemplateRecord,
  TrendPoint,
  TrendResult,
  ValidationRecord,
} from '@shared/api.interface';
import type {
  CreateExperimentDto,
  CreateMaterialDto,
  CreateSampleDto,
  CreateSampleEventDto,
  CreateSolutionDto,
  CreateTemplateDto,
  ExperimentListQueryDto,
  ExperimentTrendQueryDto,
  MaterialListQueryDto,
  SampleListQueryDto,
  SolutionListQueryDto,
  TemplateListQueryDto,
  UpdateExperimentDto,
  UpdateSolutionDto,
  UpdateTemplateDto,
} from './lab.dto';

type ExperimentRow = typeof rdExperiments.$inferSelect;
type TemplateRow = typeof rdTemplates.$inferSelect;
type SolutionRow = typeof rdSolutions.$inferSelect;
type MaterialRow = typeof rdMaterials.$inferSelect;
type SampleRow = typeof rdSamples.$inferSelect;
type SampleEventRow = typeof rdSampleEvents.$inferSelect;
type ValidationRow = typeof rdValidations.$inferSelect;
type InspectionRow = typeof rdInspections.$inferSelect;
type ApplicationRow = typeof rdApplications.$inferSelect;
type PilotRow = typeof rdPilots.$inferSelect;

export interface LabActor {
  userId: string | null;
  userName: string | null;
}

interface ProjectBrief {
  code: string;
  name: string;
}

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

const shanghaiNow = (): Date => new Date(Date.now() + SHANGHAI_OFFSET_MS);

const compactDate = (): string =>
  shanghaiNow().toISOString().slice(0, 10).replace(/-/g, '');

const todayDate = (): string => shanghaiNow().toISOString().slice(0, 10);

const currentYear = (): number => shanghaiNow().getUTCFullYear();

const asIso = (value: Date | string | null | undefined): string =>
  toIsoString(value) ?? '';

const toDateOnly = (value: string): string => {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return value;
};

const pickEnum = <T extends string>(
  value: string | null | undefined,
  allowed: readonly string[],
  fallback: T,
): T => {
  if (value && (allowed as readonly string[]).includes(value)) return value as T;
  return fallback;
};

const pad = (n: number): string => String(n).padStart(3, '0');

const nextSeqCode = (prefix: string, used: string[]): string => {
  let seq = used.length + 1;
  let code = `${prefix}${pad(seq)}`;
  const taken = new Set(used);
  while (taken.has(code)) {
    seq += 1;
    code = `${prefix}${pad(seq)}`;
  }
  return code;
};

const TEMPLATE_CATEGORY_ABBR: Record<TemplateCategory, string> = {
  experiment: 'EXP',
  coating: 'CT',
  anticorrosion: 'AC',
  validation: 'VAL',
};

const toStage = (value: string): ProjectStage =>
  isProjectStage(value) ? value : 'experiment';

const formatMetricValue = (field?: ExperimentMetricField | null): string => {
  if (!field || field.value === undefined || field.value === null) return '—';
  const raw = String(field.value).trim();
  if (raw === '') return '—';
  return field.unit ? `${raw} ${field.unit}` : raw;
};

const formatPlain = (value: string | null | undefined): string => {
  if (value === null || value === undefined) return '—';
  const raw = String(value).trim();
  return raw === '' ? '—' : raw;
};

const formatList = (value: string[] | null | undefined): string =>
  value && value.length > 0 ? value.join('、') : '—';

const summarizeExperiment = (record: ExperimentRecord): string =>
  JSON.stringify({
    code: record.code,
    title: record.title,
    status: record.status,
    version: record.version,
    reachedTarget: record.reachedTarget,
    conclusion: record.conclusion,
  });

@Injectable()
export class LabService {
  constructor(
    @Inject(PG_DATABASE) private readonly db: PostgresJsDatabase,
  ) {}

  // ============================== 实验 ==============================

  async listExperiments(
    query: ExperimentListQueryDto,
  ): Promise<PageResult<ExperimentRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const conditions: SQL[] = [];

    if (query.keyword) {
      const keyword = `%${query.keyword}%`;
      const keywordCondition = or(
        ilike(rdExperiments.code, keyword),
        ilike(rdExperiments.title, keyword),
        ilike(rdExperiments.conclusion, keyword),
      );
      if (keywordCondition) conditions.push(keywordCondition);
    }
    if (query.projectId) {
      conditions.push(eq(rdExperiments.projectId, query.projectId));
    }
    if (query.status) {
      conditions.push(eq(rdExperiments.status, query.status));
    }
    if (query.stage) {
      conditions.push(eq(rdExperiments.stage, query.stage));
    }
    if (query.experimenterId) {
      conditions.push(eq(rdExperiments.experimenterId, query.experimenterId));
    }
    if (query.from) {
      conditions.push(gte(rdExperiments.occurredAt, toDateOnly(query.from)));
    }
    if (query.to) {
      conditions.push(lte(rdExperiments.occurredAt, toDateOnly(query.to)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdExperiments)
      .where(whereClause);
    const total = totalRows.length > 0 ? Number(totalRows[0].total) : 0;

    const rows = await this.db
      .select()
      .from(rdExperiments)
      .where(whereClause)
      .orderBy(desc(rdExperiments.occurredAt), desc(rdExperiments.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const items = await this.toExperimentRecords(rows);
    return { items, total, page, pageSize };
  }

  async getExperiment(id: string): Promise<ExperimentRecord> {
    const rows = await this.db
      .select()
      .from(rdExperiments)
      .where(eq(rdExperiments.id, id))
      .limit(1);
    if (rows.length === 0) throw new NotFoundException('实验记录不存在');
    const records = await this.toExperimentRecords(rows);
    const record = records[0];
    if (!record) throw new NotFoundException('实验记录不存在');
    return record;
  }

  async createExperiment(
    dto: CreateExperimentDto,
    actor: LabActor,
  ): Promise<ExperimentRecord> {
    await this.findProject(dto.projectId);

    if (dto.parentExperimentId) {
      const parentRows = await this.db
        .select({ id: rdExperiments.id })
        .from(rdExperiments)
        .where(eq(rdExperiments.id, dto.parentExperimentId))
        .limit(1);
      if (parentRows.length === 0) {
        throw new NotFoundException('父实验记录不存在');
      }
    }

    const code = await this.nextExperimentCode();
    const submitNow = dto.submitNow === true;
    const now = new Date();

    const values: typeof rdExperiments.$inferInsert = {
      code,
      projectId: dto.projectId,
      stage: dto.stage,
      title: dto.title,
      templateId: dto.templateId ?? null,
      templateName: dto.templateName ?? null,
      templateVersion: dto.templateVersion ?? null,
      templateFields: dto.templateFields ?? null,
      experimenterId: dto.experimenterId ?? actor.userId,
      experimenterName: dto.experimenterName ?? actor.userName,
      occurredAt: toDateOnly(dto.occurredAt),
      location: dto.location ?? null,
      purpose: dto.purpose ?? null,
      plannedSteps: dto.plannedSteps ?? null,
      environment: dto.environment ?? null,
      equipment: dto.equipment ?? null,
      sampleCodes: dto.sampleCodes ?? [],
      batchNo: dto.batchNo ?? null,
      solutionId: dto.solutionId ?? null,
      solutionVersion: dto.solutionVersion ?? null,
      materialBatch: dto.materialBatch ?? null,
      dataSource: dto.dataSource ?? 'manual',
      observations: dto.observations ?? null,
      calculated: dto.calculated ?? null,
      conclusion: dto.conclusion ?? null,
      reachedTarget: dto.reachedTarget ?? 'unknown',
      failureReason: dto.failureReason ?? null,
      anomaly: dto.anomaly ?? null,
      improvement: dto.improvement ?? null,
      status: submitNow ? 'submitted' : 'draft',
      parentExperimentId: dto.parentExperimentId ?? null,
      version: 1,
      submittedAt: submitNow ? now : null,
      updatedAt: now,
    };

    const inserted = await this.db
      .insert(rdExperiments)
      .values(values)
      .returning({ id: rdExperiments.id });
    const created = inserted[0];
    if (!created) throw new ConflictException('实验记录创建失败');

    await writeAuditLog(this.db, {
      objectType: 'experiment',
      objectId: created.id,
      objectLabel: code,
      action: submitNow ? 'submit' : 'create',
      fieldSummary: `新建实验记录 ${code}`,
      newValue: JSON.stringify({ code, title: dto.title, status: values.status }),
      reason: null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getExperiment(created.id);
  }

  async updateExperiment(
    id: string,
    dto: UpdateExperimentDto,
    actor: LabActor,
  ): Promise<ExperimentRecord> {
    const rows = await this.db
      .select()
      .from(rdExperiments)
      .where(eq(rdExperiments.id, id))
      .limit(1);
    const current = rows[0];
    if (!current) throw new NotFoundException('实验记录不存在');

    const before = await this.getExperiment(id);
    const submitted = current.status === 'submitted';

    if (submitted) {
      await this.db.insert(rdExperimentRevisions).values({
        experimentId: id,
        version: current.version,
        changeReason: dto.changeReason ?? '修订',
        snapshot: before,
        operatorId: actor.userId,
        operatorName: actor.userName,
      });
    }

    const patch: Partial<typeof rdExperiments.$inferInsert> = {
      updatedAt: new Date(),
      version: submitted ? current.version + 1 : current.version,
    };

    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.stage !== undefined) patch.stage = dto.stage;
    if (dto.templateId !== undefined) patch.templateId = dto.templateId;
    if (dto.templateName !== undefined) patch.templateName = dto.templateName;
    if (dto.templateVersion !== undefined) {
      patch.templateVersion = dto.templateVersion;
    }
    if (dto.templateFields !== undefined) {
      patch.templateFields = dto.templateFields;
    }
    if (dto.experimenterId !== undefined) {
      patch.experimenterId = dto.experimenterId;
    }
    if (dto.experimenterName !== undefined) {
      patch.experimenterName = dto.experimenterName;
    }
    if (dto.occurredAt !== undefined) {
      patch.occurredAt = toDateOnly(dto.occurredAt);
    }
    if (dto.location !== undefined) patch.location = dto.location;
    if (dto.purpose !== undefined) patch.purpose = dto.purpose;
    if (dto.plannedSteps !== undefined) patch.plannedSteps = dto.plannedSteps;
    if (dto.environment !== undefined) patch.environment = dto.environment;
    if (dto.equipment !== undefined) patch.equipment = dto.equipment;
    if (dto.sampleCodes !== undefined) patch.sampleCodes = dto.sampleCodes;
    if (dto.batchNo !== undefined) patch.batchNo = dto.batchNo;
    if (dto.solutionId !== undefined) patch.solutionId = dto.solutionId;
    if (dto.solutionVersion !== undefined) {
      patch.solutionVersion = dto.solutionVersion;
    }
    if (dto.materialBatch !== undefined) patch.materialBatch = dto.materialBatch;
    if (dto.dataSource !== undefined) patch.dataSource = dto.dataSource;
    if (dto.observations !== undefined) patch.observations = dto.observations;
    if (dto.calculated !== undefined) patch.calculated = dto.calculated;
    if (dto.conclusion !== undefined) patch.conclusion = dto.conclusion;
    if (dto.reachedTarget !== undefined) {
      patch.reachedTarget = dto.reachedTarget;
    }
    if (dto.failureReason !== undefined) {
      patch.failureReason = dto.failureReason;
    }
    if (dto.anomaly !== undefined) patch.anomaly = dto.anomaly;
    if (dto.improvement !== undefined) patch.improvement = dto.improvement;

    const updated = await this.db
      .update(rdExperiments)
      .set(patch)
      .where(eq(rdExperiments.id, id))
      .returning({ id: rdExperiments.id });
    if (updated.length === 0) throw new NotFoundException('实验记录不存在');

    const after = await this.getExperiment(id);

    await writeAuditLog(this.db, {
      objectType: 'experiment',
      objectId: id,
      objectLabel: after.code,
      action: 'update',
      fieldSummary: submitted
        ? `修订已提交实验，版本 ${current.version} → ${after.version}`
        : '更新实验草稿',
      oldValue: summarizeExperiment(before),
      newValue: summarizeExperiment(after),
      reason: dto.changeReason ?? null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return after;
  }

  async submitExperiment(
    id: string,
    actor: LabActor,
  ): Promise<ExperimentRecord> {
    const rows = await this.db
      .select()
      .from(rdExperiments)
      .where(eq(rdExperiments.id, id))
      .limit(1);
    const current = rows[0];
    if (!current) throw new NotFoundException('实验记录不存在');
    if (current.status === 'submitted') {
      throw new ConflictException('实验记录已提交，无需重复提交');
    }

    const now = new Date();
    const updated = await this.db
      .update(rdExperiments)
      .set({ status: 'submitted', submittedAt: now, updatedAt: now })
      .where(eq(rdExperiments.id, id))
      .returning({ id: rdExperiments.id });
    if (updated.length === 0) throw new NotFoundException('实验记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'experiment',
      objectId: id,
      objectLabel: current.code,
      action: 'submit',
      fieldSummary: '提交实验记录',
      oldValue: JSON.stringify({ status: current.status }),
      newValue: JSON.stringify({ status: 'submitted' }),
      reason: null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getExperiment(id);
  }

  async listRevisions(id: string): Promise<ExperimentRevisionRecord[]> {
    await this.getExperiment(id);
    const rows = await this.db
      .select()
      .from(rdExperimentRevisions)
      .where(eq(rdExperimentRevisions.experimentId, id))
      .orderBy(
        desc(rdExperimentRevisions.version),
        desc(rdExperimentRevisions.createdAt),
      );

    return rows.map((row) => ({
      id: row.id,
      experimentId: row.experimentId,
      version: row.version,
      changeReason: row.changeReason ?? null,
      snapshot: (row.snapshot as ExperimentRecord | null) ?? null,
      operatorId: row.operatorId ?? null,
      operatorName: row.operatorName ?? null,
      createdAt: asIso(row.createdAt),
    }));
  }

  async diffExperiments(id: string, againstId: string): Promise<ExperimentDiff> {
    const [target, base] = await Promise.all([
      this.getExperiment(id),
      this.getExperiment(againstId),
    ]);

    const changedFields: ExperimentDiffItem[] = this.scalarDiffItems(
      base,
      target,
    );
    const metricDiffs: ExperimentDiffItem[] = this.metricDiffItems(base, target);

    return { base, target, changedFields, metricDiffs };
  }

  async getTrend(query: ExperimentTrendQueryDto): Promise<TrendResult> {
    await this.findProject(query.projectId);

    const rows = await this.db
      .select()
      .from(rdExperiments)
      .where(
        and(
          eq(rdExperiments.projectId, query.projectId),
          eq(rdExperiments.status, 'submitted'),
        ),
      )
      .orderBy(asc(rdExperiments.occurredAt));

    const points: TrendPoint[] = [];
    let metricLabel = query.metricKey;
    let unit: string | null = null;
    let labelResolved = false;

    rows.forEach((row) => {
      const fields =
        (row.templateFields as ExperimentMetricField[] | null) ?? [];
      const field = fields.find((item) => item.key === query.metricKey);
      if (!field) return;
      if (!labelResolved) {
        metricLabel = field.label;
        unit = field.unit ?? null;
        labelResolved = true;
      }
      const raw = field.value;
      if (raw === null || raw === undefined) return;
      const text = String(raw).trim();
      if (text === '') return;
      const value = Number(text);
      if (!Number.isFinite(value)) return;
      points.push({
        experimentId: row.id,
        code: row.code,
        occurredAt: row.occurredAt,
        value,
        sampleCode: row.sampleCodes.length > 0 ? row.sampleCodes[0] : null,
        solutionVersion: row.solutionVersion ?? null,
      });
    });

    return { metricKey: query.metricKey, metricLabel, unit, points };
  }

  // ============================== 模板 ==============================

  async listTemplates(query: TemplateListQueryDto): Promise<TemplateRecord[]> {
    const conditions: SQL[] = [];
    if (query.category) {
      conditions.push(eq(rdTemplates.category, query.category));
    }
    if (query.domain) conditions.push(eq(rdTemplates.domain, query.domain));
    if (query.status) conditions.push(eq(rdTemplates.status, query.status));

    const rows = await this.db
      .select()
      .from(rdTemplates)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(rdTemplates.updatedAt));

    return rows.map((row) => this.mapTemplate(row));
  }

  async createTemplate(
    dto: CreateTemplateDto,
    actor: LabActor,
  ): Promise<TemplateRecord> {
    const code =
      dto.code && dto.code.trim() !== ''
        ? dto.code.trim()
        : await this.nextTemplateCode(dto.category);

    const duplicated = await this.db
      .select({ id: rdTemplates.id })
      .from(rdTemplates)
      .where(eq(rdTemplates.code, code))
      .limit(1);
    if (duplicated.length > 0) {
      throw new ConflictException(`模板编号 ${code} 已存在`);
    }

    const inserted = await this.db
      .insert(rdTemplates)
      .values({
        code,
        name: dto.name,
        domain: dto.domain,
        category: dto.category,
        version: 1,
        status: 'active',
        description: dto.description ?? null,
        fields: dto.fields,
      })
      .returning({ id: rdTemplates.id });
    const created = inserted[0];
    if (!created) throw new ConflictException('模板创建失败');

    await writeAuditLog(this.db, {
      objectType: 'template',
      objectId: created.id,
      objectLabel: code,
      action: 'create',
      fieldSummary: `新建模板 ${dto.name}`,
      newValue: JSON.stringify({ code, name: dto.name, version: 1 }),
      reason: null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getTemplate(created.id);
  }

  async updateTemplate(
    id: string,
    dto: UpdateTemplateDto,
    actor: LabActor,
  ): Promise<TemplateRecord> {
    const rows = await this.db
      .select()
      .from(rdTemplates)
      .where(eq(rdTemplates.id, id))
      .limit(1);
    const current = rows[0];
    if (!current) throw new NotFoundException('模板不存在');

    const patch: Partial<typeof rdTemplates.$inferInsert> = {
      updatedAt: new Date(),
    };
    let contentChanged = false;

    if (dto.name !== undefined && dto.name !== current.name) {
      patch.name = dto.name;
      contentChanged = true;
    }
    if (dto.domain !== undefined && dto.domain !== current.domain) {
      patch.domain = dto.domain;
      contentChanged = true;
    }
    if (dto.category !== undefined && dto.category !== current.category) {
      patch.category = dto.category;
      contentChanged = true;
    }
    if (
      dto.description !== undefined &&
      (dto.description ?? null) !== (current.description ?? null)
    ) {
      patch.description = dto.description;
      contentChanged = true;
    }
    if (
      dto.fields !== undefined &&
      JSON.stringify(dto.fields) !== JSON.stringify(current.fields ?? [])
    ) {
      patch.fields = dto.fields;
      contentChanged = true;
    }
    if (dto.status !== undefined) patch.status = dto.status;

    if (contentChanged) patch.version = current.version + 1;

    const updated = await this.db
      .update(rdTemplates)
      .set(patch)
      .where(eq(rdTemplates.id, id))
      .returning({ id: rdTemplates.id });
    if (updated.length === 0) throw new NotFoundException('模板不存在');

    const after = await this.getTemplate(id);

    await writeAuditLog(this.db, {
      objectType: 'template',
      objectId: id,
      objectLabel: after.code,
      action: 'update',
      fieldSummary: contentChanged
        ? `更新模板内容，版本 ${current.version} → ${after.version}`
        : '更新模板属性',
      oldValue: JSON.stringify({
        name: current.name,
        version: current.version,
        status: current.status,
      }),
      newValue: JSON.stringify({
        name: after.name,
        version: after.version,
        status: after.status,
      }),
      reason: null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return after;
  }

  // ============================== 技术方案 ==============================

  async listSolutions(
    query: SolutionListQueryDto,
  ): Promise<PageResult<SolutionRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const conditions: SQL[] = [];

    if (query.projectId) {
      conditions.push(eq(rdSolutions.projectId, query.projectId));
    }
    if (query.keyword) {
      const keyword = `%${query.keyword}%`;
      const keywordCondition = or(
        ilike(rdSolutions.code, keyword),
        ilike(rdSolutions.name, keyword),
        ilike(rdSolutions.content, keyword),
      );
      if (keywordCondition) conditions.push(keywordCondition);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdSolutions)
      .where(whereClause);
    const total = totalRows.length > 0 ? Number(totalRows[0].total) : 0;

    const rows = await this.db
      .select()
      .from(rdSolutions)
      .where(whereClause)
      .orderBy(desc(rdSolutions.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const projectIds = [...new Set(rows.map((row) => row.projectId))];
    const projects = await this.loadProjects(projectIds);
    const items = rows.map((row) =>
      this.mapSolution(row, projects.get(row.projectId)?.name ?? null),
    );

    return { items, total, page, pageSize };
  }

  async createSolution(
    dto: CreateSolutionDto,
    actor: LabActor,
  ): Promise<SolutionRecord> {
    const project = await this.findProject(dto.projectId);
    const code = await this.nextSolutionCode();

    const inserted = await this.db
      .insert(rdSolutions)
      .values({
        code,
        projectId: dto.projectId,
        domain: dto.domain,
        name: dto.name,
        version: 1,
        status: dto.status ?? 'draft',
        content: dto.content ?? null,
        changeItems: dto.changeItems ?? null,
        changeReason: dto.changeReason ?? null,
        experimentResult: dto.experimentResult ?? null,
        parentSolutionId: dto.parentSolutionId ?? null,
        operatorId: actor.userId,
        operatorName: actor.userName,
      })
      .returning({ id: rdSolutions.id });
    const created = inserted[0];
    if (!created) throw new ConflictException('技术方案创建失败');

    await writeAuditLog(this.db, {
      objectType: 'solution',
      objectId: created.id,
      objectLabel: code,
      action: 'create',
      fieldSummary: `新建技术方案 ${dto.name}`,
      newValue: JSON.stringify({ code, name: dto.name, version: 1 }),
      reason: dto.changeReason ?? null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getSolution(created.id);
  }

  async updateSolution(
    id: string,
    dto: UpdateSolutionDto,
    actor: LabActor,
  ): Promise<SolutionRecord> {
    const rows = await this.db
      .select()
      .from(rdSolutions)
      .where(eq(rdSolutions.id, id))
      .limit(1);
    const current = rows[0];
    if (!current) throw new NotFoundException('技术方案不存在');

    const patch: Partial<typeof rdSolutions.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.domain !== undefined) patch.domain = dto.domain;
    if (dto.content !== undefined) patch.content = dto.content;
    if (dto.changeItems !== undefined) patch.changeItems = dto.changeItems;
    if (dto.changeReason !== undefined) patch.changeReason = dto.changeReason;
    if (dto.experimentResult !== undefined) {
      patch.experimentResult = dto.experimentResult;
    }
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.version !== undefined) patch.version = dto.version;

    const updated = await this.db
      .update(rdSolutions)
      .set(patch)
      .where(eq(rdSolutions.id, id))
      .returning({ id: rdSolutions.id });
    if (updated.length === 0) throw new NotFoundException('技术方案不存在');

    const after = await this.getSolution(id);

    await writeAuditLog(this.db, {
      objectType: 'solution',
      objectId: id,
      objectLabel: after.code,
      action: 'update',
      fieldSummary: '更新技术方案',
      oldValue: JSON.stringify({
        name: current.name,
        status: current.status,
        version: current.version,
      }),
      newValue: JSON.stringify({
        name: after.name,
        status: after.status,
        version: after.version,
      }),
      reason: dto.changeReason ?? null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return after;
  }

  // ============================== 材料 ==============================

  async listMaterials(
    query: MaterialListQueryDto,
  ): Promise<PageResult<MaterialRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const conditions: SQL[] = [];

    if (query.projectId) {
      conditions.push(eq(rdMaterials.projectId, query.projectId));
    }
    if (query.keyword) {
      const keyword = `%${query.keyword}%`;
      const keywordCondition = or(
        ilike(rdMaterials.code, keyword),
        ilike(rdMaterials.name, keyword),
        ilike(rdMaterials.spec, keyword),
        ilike(rdMaterials.manufacturer, keyword),
        ilike(rdMaterials.batchNo, keyword),
      );
      if (keywordCondition) conditions.push(keywordCondition);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdMaterials)
      .where(whereClause);
    const total = totalRows.length > 0 ? Number(totalRows[0].total) : 0;

    const rows = await this.db
      .select()
      .from(rdMaterials)
      .where(whereClause)
      .orderBy(desc(rdMaterials.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const projectIds = rows
      .map((row) => row.projectId)
      .filter((value): value is string => Boolean(value));
    const projects = await this.loadProjects([...new Set(projectIds)]);
    const items = rows.map((row) => this.mapMaterial(row, projects));

    return { items, total, page, pageSize };
  }

  async createMaterial(
    dto: CreateMaterialDto,
    actor: LabActor,
  ): Promise<MaterialRecord> {
    if (dto.projectId) {
      await this.findProject(dto.projectId);
    }
    const code = await this.nextMaterialCode();

    const inserted = await this.db
      .insert(rdMaterials)
      .values({
        code,
        projectId: dto.projectId ?? null,
        name: dto.name,
        spec: dto.spec ?? null,
        manufacturer: dto.manufacturer ?? null,
        supplier: dto.supplier ?? null,
        batchNo: dto.batchNo ?? null,
        purchaseInfo: dto.purchaseInfo ?? null,
        qualityFiles: dto.qualityFiles ?? null,
        techFiles: dto.techFiles ?? null,
        validUntil: dto.validUntil ? toDateOnly(dto.validUntil) : null,
        relatedExperimentIds: dto.relatedExperimentIds ?? [],
      })
      .returning({ id: rdMaterials.id });
    const created = inserted[0];
    if (!created) throw new ConflictException('材料档案创建失败');

    await writeAuditLog(this.db, {
      objectType: 'material',
      objectId: created.id,
      objectLabel: code,
      action: 'create',
      fieldSummary: `新建材料档案 ${dto.name}`,
      newValue: JSON.stringify({ code, name: dto.name }),
      reason: null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getMaterial(created.id);
  }

  // ============================== 样品 ==============================

  async listSamples(
    query: SampleListQueryDto,
  ): Promise<PageResult<SampleRecord>> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const conditions: SQL[] = [];

    if (query.projectId) {
      conditions.push(eq(rdSamples.projectId, query.projectId));
    }
    if (query.keyword) {
      const keyword = `%${query.keyword}%`;
      const keywordCondition = or(
        ilike(rdSamples.code, keyword),
        ilike(rdSamples.name, keyword),
        ilike(rdSamples.batchNo, keyword),
      );
      if (keywordCondition) conditions.push(keywordCondition);
    }
    if (query.status) {
      conditions.push(eq(rdSamples.status, query.status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const totalRows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rdSamples)
      .where(whereClause);
    const total = totalRows.length > 0 ? Number(totalRows[0].total) : 0;

    const rows = await this.db
      .select()
      .from(rdSamples)
      .where(whereClause)
      .orderBy(desc(rdSamples.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const projectIds = [...new Set(rows.map((row) => row.projectId))];
    const [projects, eventCounts] = await Promise.all([
      this.loadProjects(projectIds),
      this.loadSampleEventCounts(rows.map((row) => row.id)),
    ]);

    const items = rows.map((row) =>
      this.mapSample(
        row,
        projects.get(row.projectId)?.name ?? null,
        eventCounts.get(row.id) ?? 0,
      ),
    );

    return { items, total, page, pageSize };
  }

  async createSample(
    dto: CreateSampleDto,
    actor: LabActor,
  ): Promise<SampleRecord> {
    await this.findProject(dto.projectId);

    let code = dto.code?.trim() ?? '';
    if (code !== '') {
      const duplicated = await this.db
        .select({ id: rdSamples.id })
        .from(rdSamples)
        .where(eq(rdSamples.code, code))
        .limit(1);
      if (duplicated.length > 0) {
        throw new ConflictException(`样品编号 ${code} 已存在`);
      }
    } else {
      code = await this.nextSampleCode();
    }

    const producedAt = dto.producedAt ? toDateOnly(dto.producedAt) : todayDate();

    const inserted = await this.db
      .insert(rdSamples)
      .values({
        code,
        projectId: dto.projectId,
        name: dto.name,
        batchNo: dto.batchNo ?? null,
        sourceType: dto.sourceType ?? 'experiment',
        sourceLabel: dto.sourceLabel ?? null,
        producedAt,
        quantity: dto.quantity ?? null,
        custodian: dto.custodian ?? null,
        status: dto.status ?? 'produced',
        location: dto.location ?? null,
        note: dto.note ?? null,
      })
      .returning({ id: rdSamples.id });
    const created = inserted[0];
    if (!created) throw new ConflictException('样品创建失败');

    await this.db.insert(rdSampleEvents).values({
      sampleId: created.id,
      eventType: 'produce',
      occurredAt: producedAt,
      actorName: actor.userName,
      detail: `样品建档：${dto.name}`,
      relatedType: null,
      relatedId: null,
      relatedLabel: null,
    });

    await writeAuditLog(this.db, {
      objectType: 'sample',
      objectId: created.id,
      objectLabel: code,
      action: 'create',
      fieldSummary: `新建样品 ${dto.name}`,
      newValue: JSON.stringify({ code, name: dto.name, status: dto.status ?? 'produced' }),
      reason: null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    return this.getSample(created.id);
  }

  async getSampleDetail(id: string): Promise<SampleDetail> {
    const sample = await this.getSample(id);

    const [eventRows, experimentRows, validationRows, inspectionRows, applicationRows, pilotRows] =
      await Promise.all([
        this.db
          .select()
          .from(rdSampleEvents)
          .where(eq(rdSampleEvents.sampleId, id))
          .orderBy(desc(rdSampleEvents.occurredAt)),
        this.db
          .select()
          .from(rdExperiments)
          .where(sql`${rdExperiments.sampleCodes} @> ARRAY[${sample.code}]::text[]`)
          .orderBy(desc(rdExperiments.occurredAt)),
        this.db
          .select()
          .from(rdValidations)
          .where(eq(rdValidations.sampleCode, sample.code))
          .orderBy(desc(rdValidations.testedAt)),
        this.db
          .select()
          .from(rdInspections)
          .where(eq(rdInspections.sampleCode, sample.code))
          .orderBy(desc(rdInspections.createdAt)),
        this.db
          .select()
          .from(rdApplications)
          .where(eq(rdApplications.sampleCode, sample.code))
          .orderBy(desc(rdApplications.appliedAt)),
        this.db
          .select()
          .from(rdPilots)
          .where(eq(rdPilots.projectId, sample.projectId))
          .orderBy(desc(rdPilots.pilotDate)),
      ]);

    const events = eventRows.map((row) => this.mapSampleEvent(row));
    const relatedExperiments = await this.toExperimentRecords(experimentRows);
    const relatedValidations = validationRows.map((row) =>
      this.mapValidation(row, sample.projectName),
    );
    const relatedInspections = inspectionRows.map((row) =>
      this.mapInspection(row, sample.projectName),
    );
    const relatedApplications = applicationRows.map((row) =>
      this.mapApplication(row, sample.projectName),
    );
    const relatedPilots = pilotRows.map((row) =>
      this.mapPilot(row, sample.projectName),
    );

    const trace: SampleTraceItem[] = [];
    events.forEach((event) => {
      trace.push({
        id: event.id,
        type: `event:${event.eventType}`,
        label: SAMPLE_EVENT_LABELS[event.eventType],
        description: event.detail,
        occurredAt: event.occurredAt,
        linkType: event.relatedType,
        linkId: event.relatedId,
      });
    });
    relatedExperiments.forEach((experiment) => {
      trace.push({
        id: experiment.id,
        type: 'experiment',
        label: `实验 ${experiment.code}`,
        description: experiment.title,
        occurredAt: experiment.occurredAt,
        linkType: 'experiment',
        linkId: experiment.id,
      });
    });
    relatedValidations.forEach((validation) => {
      trace.push({
        id: validation.id,
        type: 'validation',
        label: `性能验证 ${validation.code}`,
        description: validation.method ?? validation.plan,
        occurredAt: validation.testedAt,
        linkType: 'validation',
        linkId: validation.id,
      });
    });
    relatedPilots.forEach((pilot) => {
      trace.push({
        id: pilot.id,
        type: 'pilot',
        label: `中试 ${pilot.code}`,
        description: pilot.scale ?? pilot.keyProcess,
        occurredAt: pilot.pilotDate,
        linkType: 'pilot',
        linkId: pilot.id,
      });
    });
    relatedInspections.forEach((inspection) => {
      trace.push({
        id: inspection.id,
        type: 'inspection',
        label: `第三方检测 ${inspection.code}`,
        description: inspection.agency,
        occurredAt: inspection.sentAt,
        linkType: 'inspection',
        linkId: inspection.id,
      });
    });
    relatedApplications.forEach((application) => {
      trace.push({
        id: application.id,
        type: 'application',
        label: `客户应用 ${application.code}`,
        description: application.customer,
        occurredAt: application.appliedAt,
        linkType: 'application',
        linkId: application.id,
      });
    });

    trace.sort((a, b) => {
      if (!a.occurredAt && !b.occurredAt) return 0;
      if (!a.occurredAt) return 1;
      if (!b.occurredAt) return -1;
      return a.occurredAt.localeCompare(b.occurredAt);
    });

    return {
      ...sample,
      events,
      relatedExperiments,
      relatedValidations,
      relatedInspections,
      relatedApplications,
      relatedPilots,
      trace,
    };
  }

  async createSampleEvent(
    sampleId: string,
    dto: CreateSampleEventDto,
    actor: LabActor,
  ): Promise<SampleEventRecord> {
    const rows = await this.db
      .select()
      .from(rdSamples)
      .where(eq(rdSamples.id, sampleId))
      .limit(1);
    const sample = rows[0];
    if (!sample) throw new NotFoundException('样品不存在');

    const occurredAt = dto.occurredAt
      ? toDateOnly(dto.occurredAt)
      : todayDate();

    const inserted = await this.db
      .insert(rdSampleEvents)
      .values({
        sampleId,
        eventType: dto.eventType,
        occurredAt,
        actorName: dto.actorName ?? actor.userName,
        detail: dto.detail ?? null,
        relatedType: dto.relatedType ?? null,
        relatedId: dto.relatedId ?? null,
        relatedLabel: dto.relatedLabel ?? null,
      })
      .returning({ id: rdSampleEvents.id });
    const created = inserted[0];
    if (!created) throw new ConflictException('样品事件创建失败');

    const nextStatus = this.statusAfterEvent(dto.eventType);
    if (nextStatus) {
      await this.db
        .update(rdSamples)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(rdSamples.id, sampleId));
    }

    await writeAuditLog(this.db, {
      objectType: 'sample',
      objectId: sampleId,
      objectLabel: sample.code,
      action: 'update',
      fieldSummary: `新增样品事件：${SAMPLE_EVENT_LABELS[dto.eventType]}`,
      oldValue: JSON.stringify({ status: sample.status }),
      newValue: JSON.stringify({ status: nextStatus ?? sample.status }),
      reason: dto.detail ?? null,
      operatorId: actor.userId,
      operatorName: actor.userName,
    });

    const eventRows = await this.db
      .select()
      .from(rdSampleEvents)
      .where(eq(rdSampleEvents.id, created.id))
      .limit(1);
    const event = eventRows[0];
    if (!event) throw new NotFoundException('样品事件不存在');
    return this.mapSampleEvent(event);
  }

  // ============================== 内部方法 ==============================

  private statusAfterEvent(eventType: SampleEventType): SampleStatus | null {
    if (eventType === 'send') return 'sent';
    if (eventType === 'receive') return 'received';
    if (eventType === 'store') return 'stored';
    if (eventType === 'dispose') return 'disposed';
    return null;
  }

  private async findProject(projectId: string): Promise<ProjectBrief & { id: string }> {
    const rows = await this.db
      .select({ id: rdProjects.id, code: rdProjects.code, name: rdProjects.name })
      .from(rdProjects)
      .where(eq(rdProjects.id, projectId))
      .limit(1);
    const project = rows[0];
    if (!project) throw new NotFoundException('项目不存在');
    return project;
  }

  private async loadProjects(
    projectIds: string[],
  ): Promise<Map<string, ProjectBrief>> {
    const result = new Map<string, ProjectBrief>();
    const ids = projectIds.filter((id) => Boolean(id));
    if (ids.length === 0) return result;

    const rows = await this.db
      .select({ id: rdProjects.id, code: rdProjects.code, name: rdProjects.name })
      .from(rdProjects)
      .where(inArray(rdProjects.id, ids));
    rows.forEach((row) => {
      result.set(row.id, { code: row.code, name: row.name });
    });
    return result;
  }

  private async loadFileCounts(
    experimentIds: string[],
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (experimentIds.length === 0) return result;

    const rows = await this.db
      .select({
        ownerId: rdFiles.ownerId,
        total: sql<number>`count(*)::int`,
      })
      .from(rdFiles)
      .where(
        and(
          eq(rdFiles.ownerType, 'experiment'),
          inArray(rdFiles.ownerId, experimentIds),
        ),
      )
      .groupBy(rdFiles.ownerId);

    rows.forEach((row) => {
      if (row.ownerId) result.set(row.ownerId, Number(row.total));
    });
    return result;
  }

  private async loadSampleEventCounts(
    sampleIds: string[],
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (sampleIds.length === 0) return result;

    const rows = await this.db
      .select({
        sampleId: rdSampleEvents.sampleId,
        total: sql<number>`count(*)::int`,
      })
      .from(rdSampleEvents)
      .where(inArray(rdSampleEvents.sampleId, sampleIds))
      .groupBy(rdSampleEvents.sampleId);

    rows.forEach((row) => {
      result.set(row.sampleId, Number(row.total));
    });
    return result;
  }

  private async toExperimentRecords(
    rows: ExperimentRow[],
  ): Promise<ExperimentRecord[]> {
    if (rows.length === 0) return [];
    const projectIds = [...new Set(rows.map((row) => row.projectId))];
    const [projects, fileCounts] = await Promise.all([
      this.loadProjects(projectIds),
      this.loadFileCounts(rows.map((row) => row.id)),
    ]);
    return rows.map((row) =>
      this.mapExperiment(
        row,
        projects.get(row.projectId) ?? null,
        fileCounts.get(row.id) ?? 0,
      ),
    );
  }

  private mapExperiment(
    row: ExperimentRow,
    project: ProjectBrief | null,
    fileCount: number,
  ): ExperimentRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectCode: project?.code ?? null,
      projectName: project?.name ?? null,
      stage: toStage(row.stage),
      title: row.title,
      templateId: row.templateId ?? null,
      templateName: row.templateName ?? null,
      templateVersion: row.templateVersion ?? null,
      templateFields:
        (row.templateFields as ExperimentMetricField[] | null) ?? null,
      experimenterId: row.experimenterId ?? null,
      experimenterName: row.experimenterName ?? null,
      occurredAt: row.occurredAt,
      location: row.location ?? null,
      purpose: row.purpose ?? null,
      plannedSteps: row.plannedSteps ?? null,
      environment: row.environment ?? null,
      equipment: row.equipment ?? null,
      sampleCodes: row.sampleCodes ?? [],
      batchNo: row.batchNo ?? null,
      solutionId: row.solutionId ?? null,
      solutionVersion: row.solutionVersion ?? null,
      materialBatch: row.materialBatch ?? null,
      dataSource: pickEnum<ExperimentDataSource>(
        row.dataSource,
        EXPERIMENT_DATA_SOURCES,
        'manual',
      ),
      observations: row.observations ?? null,
      calculated: row.calculated ?? null,
      conclusion: row.conclusion ?? null,
      reachedTarget: pickEnum<TargetResult>(
        row.reachedTarget,
        TARGET_RESULTS,
        'unknown',
      ),
      failureReason: row.failureReason ?? null,
      anomaly: row.anomaly ?? null,
      improvement: row.improvement ?? null,
      fileNote: row.fileNote ?? null,
      status: pickEnum<ExperimentStatus>(
        row.status,
        EXPERIMENT_STATUSES,
        'draft',
      ),
      parentExperimentId: row.parentExperimentId ?? null,
      version: row.version,
      isHistory: row.isHistory,
      submittedAt: toIsoString(row.submittedAt),
      createdAt: asIso(row.createdAt),
      updatedAt: asIso(row.updatedAt),
      isDemo: row.isDemo,
      fileCount,
    };
  }

  private scalarDiffItems(
    base: ExperimentRecord,
    target: ExperimentRecord,
  ): ExperimentDiffItem[] {
    const pairs: { key: string; label: string; before: string; after: string }[] = [
      { key: 'title', label: '实验标题', before: base.title, after: target.title },
      {
        key: 'stage',
        label: '所属阶段',
        before: PROJECT_STAGE_LABELS[base.stage],
        after: PROJECT_STAGE_LABELS[target.stage],
      },
      {
        key: 'experimenterName',
        label: '实验人',
        before: formatPlain(base.experimenterName),
        after: formatPlain(target.experimenterName),
      },
      {
        key: 'occurredAt',
        label: '实验日期',
        before: base.occurredAt,
        after: target.occurredAt,
      },
      {
        key: 'location',
        label: '实验地点',
        before: formatPlain(base.location),
        after: formatPlain(target.location),
      },
      {
        key: 'purpose',
        label: '实验目的',
        before: formatPlain(base.purpose),
        after: formatPlain(target.purpose),
      },
      {
        key: 'plannedSteps',
        label: '计划步骤',
        before: formatPlain(base.plannedSteps),
        after: formatPlain(target.plannedSteps),
      },
      {
        key: 'environment',
        label: '环境条件',
        before: formatPlain(base.environment),
        after: formatPlain(target.environment),
      },
      {
        key: 'equipment',
        label: '仪器设备',
        before: formatPlain(base.equipment),
        after: formatPlain(target.equipment),
      },
      {
        key: 'sampleCodes',
        label: '样品编号',
        before: formatList(base.sampleCodes),
        after: formatList(target.sampleCodes),
      },
      {
        key: 'batchNo',
        label: '批次号',
        before: formatPlain(base.batchNo),
        after: formatPlain(target.batchNo),
      },
      {
        key: 'solutionVersion',
        label: '方案版本',
        before: formatPlain(base.solutionVersion),
        after: formatPlain(target.solutionVersion),
      },
      {
        key: 'materialBatch',
        label: '物料批次',
        before: formatPlain(base.materialBatch),
        after: formatPlain(target.materialBatch),
      },
      {
        key: 'dataSource',
        label: '数据来源',
        before: base.dataSource,
        after: target.dataSource,
      },
      {
        key: 'observations',
        label: '实验现象',
        before: formatPlain(base.observations),
        after: formatPlain(target.observations),
      },
      {
        key: 'calculated',
        label: '计算值',
        before: formatPlain(base.calculated),
        after: formatPlain(target.calculated),
      },
      {
        key: 'conclusion',
        label: '结论',
        before: formatPlain(base.conclusion),
        after: formatPlain(target.conclusion),
      },
      {
        key: 'reachedTarget',
        label: '达标判定',
        before: base.reachedTarget,
        after: target.reachedTarget,
      },
      {
        key: 'failureReason',
        label: '失败原因',
        before: formatPlain(base.failureReason),
        after: formatPlain(target.failureReason),
      },
      {
        key: 'anomaly',
        label: '异常情况',
        before: formatPlain(base.anomaly),
        after: formatPlain(target.anomaly),
      },
      {
        key: 'improvement',
        label: '改进措施',
        before: formatPlain(base.improvement),
        after: formatPlain(target.improvement),
      },
    ];

    return pairs
      .filter((pair) => pair.before !== pair.after)
      .map((pair) => ({
        key: pair.key,
        label: pair.label,
        before: pair.before,
        after: pair.after,
      }));
  }

  private metricDiffItems(
    base: ExperimentRecord,
    target: ExperimentRecord,
  ): ExperimentDiffItem[] {
    const baseFields = base.templateFields ?? [];
    const targetFields = target.templateFields ?? [];
    const keys: string[] = [];
    targetFields.forEach((field) => {
      if (!keys.includes(field.key)) keys.push(field.key);
    });
    baseFields.forEach((field) => {
      if (!keys.includes(field.key)) keys.push(field.key);
    });

    const items: ExperimentDiffItem[] = [];
    keys.forEach((key) => {
      const baseField = baseFields.find((field) => field.key === key) ?? null;
      const targetField =
        targetFields.find((field) => field.key === key) ?? null;
      const before = formatMetricValue(baseField);
      const after = formatMetricValue(targetField);
      if (before === after) return;
      items.push({
        key,
        label: targetField?.label ?? baseField?.label ?? key,
        before,
        after,
      });
    });
    return items;
  }

  private mapTemplate(row: TemplateRow): TemplateRecord {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      domain: pickEnum<ProjectDomain>(row.domain, PROJECT_DOMAINS, 'coating'),
      category: pickEnum<TemplateCategory>(
        row.category,
        TEMPLATE_CATEGORIES,
        'experiment',
      ),
      version: row.version,
      status: row.status,
      description: row.description ?? null,
      fields: (row.fields as TemplateField[] | null) ?? [],
      updatedAt: asIso(row.updatedAt),
      isDemo: row.isDemo,
    };
  }

  private mapSolution(
    row: SolutionRow,
    projectName: string | null,
  ): SolutionRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      domain: pickEnum<ProjectDomain>(row.domain, PROJECT_DOMAINS, 'coating'),
      name: row.name,
      version: row.version,
      status: row.status,
      content: row.content ?? null,
      changeItems: row.changeItems ?? null,
      changeReason: row.changeReason ?? null,
      experimentResult: row.experimentResult ?? null,
      parentSolutionId: row.parentSolutionId ?? null,
      operatorId: row.operatorId ?? null,
      operatorName: row.operatorName ?? null,
      createdAt: asIso(row.createdAt),
      isDemo: row.isDemo,
    };
  }

  private mapMaterial(
    row: MaterialRow,
    projects: Map<string, ProjectBrief>,
  ): MaterialRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId ?? null,
      projectName: row.projectId
        ? projects.get(row.projectId)?.name ?? null
        : null,
      name: row.name,
      spec: row.spec ?? null,
      manufacturer: row.manufacturer ?? null,
      supplier: row.supplier ?? null,
      batchNo: row.batchNo ?? null,
      purchaseInfo: row.purchaseInfo ?? null,
      qualityFiles: row.qualityFiles ?? null,
      techFiles: row.techFiles ?? null,
      validUntil: row.validUntil ?? null,
      relatedExperimentIds: row.relatedExperimentIds ?? [],
      isDemo: row.isDemo,
      createdAt: asIso(row.createdAt),
    };
  }

  private mapSample(
    row: SampleRow,
    projectName: string | null,
    eventCount: number,
  ): SampleRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      name: row.name,
      batchNo: row.batchNo ?? null,
      sourceType: row.sourceType,
      sourceLabel: row.sourceLabel ?? null,
      producedAt: row.producedAt ?? null,
      quantity: row.quantity ?? null,
      custodian: row.custodian ?? null,
      status: pickEnum<SampleStatus>(row.status, SAMPLE_STATUSES, 'produced'),
      location: row.location ?? null,
      note: row.note ?? null,
      isDemo: row.isDemo,
      createdAt: asIso(row.createdAt),
      eventCount,
    };
  }

  private mapSampleEvent(row: SampleEventRow): SampleEventRecord {
    return {
      id: row.id,
      sampleId: row.sampleId,
      eventType: pickEnum<SampleEventType>(
        row.eventType,
        SAMPLE_EVENT_TYPES,
        'produce',
      ),
      occurredAt: row.occurredAt ?? null,
      actorName: row.actorName ?? null,
      detail: row.detail ?? null,
      relatedType: row.relatedType ?? null,
      relatedId: row.relatedId ?? null,
      relatedLabel: row.relatedLabel ?? null,
      isDemo: row.isDemo,
    };
  }

  private mapValidation(
    row: ValidationRow,
    projectName: string | null,
  ): ValidationRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      sampleCode: row.sampleCode ?? null,
      plan: row.plan ?? null,
      method: row.method ?? null,
      equipment: row.equipment ?? null,
      testerId: row.testerId ?? null,
      testerName: row.testerName ?? null,
      testedAt: row.testedAt,
      standardId: row.standardId ?? null,
      standardLabel: row.standardLabel ?? null,
      targetValue: row.targetValue ?? null,
      measuredValue: row.measuredValue ?? null,
      unit: row.unit ?? null,
      uncertainty: row.uncertainty ?? null,
      anomaly: row.anomaly ?? null,
      qualified: pickEnum<QualifiedResult>(
        row.qualified,
        QUALIFIED_RESULTS,
        'unknown',
      ),
      fileNote: row.fileNote ?? null,
      isDemo: row.isDemo,
      createdAt: asIso(row.createdAt),
    };
  }

  private mapInspection(
    row: InspectionRow,
    projectName: string | null,
  ): InspectionRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      sampleCode: row.sampleCode ?? null,
      agency: row.agency,
      agencyQualification: row.agencyQualification ?? null,
      sentAt: row.sentAt ?? null,
      standard: row.standard ?? null,
      requirement: row.requirement ?? null,
      expectedAt: row.expectedAt ?? null,
      fee: row.fee ?? null,
      handlerId: row.handlerId ?? null,
      handlerName: row.handlerName ?? null,
      reportNo: row.reportNo ?? null,
      issuer: row.issuer ?? null,
      reportDate: row.reportDate ?? null,
      reportValues: (row.reportValues as InspectionValue[] | null) ?? null,
      conclusion: pickEnum<QualifiedResult>(
        row.conclusion,
        QUALIFIED_RESULTS,
        'unknown',
      ),
      rectification: row.rectification ?? null,
      reinspectionOf: row.reinspectionOf ?? null,
      reportNote: row.reportNote ?? null,
      isDemo: row.isDemo,
      createdAt: asIso(row.createdAt),
    };
  }

  private mapApplication(
    row: ApplicationRow,
    projectName: string | null,
  ): ApplicationRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      customer: row.customer,
      site: row.site ?? null,
      product: row.product ?? null,
      sampleCode: row.sampleCode ?? null,
      solutionVersion: row.solutionVersion ?? null,
      conditions: row.conditions ?? null,
      appliedAt: row.appliedAt,
      method: row.method ?? null,
      handlerId: row.handlerId ?? null,
      handlerName: row.handlerName ?? null,
      followUpAt: row.followUpAt ?? null,
      evidenceNote: row.evidenceNote ?? null,
      customerFeedback: row.customerFeedback ?? null,
      effectTracking: row.effectTracking ?? null,
      isCase: row.isCase,
      caseSummary: row.caseSummary ?? null,
      isDemo: row.isDemo,
      createdAt: asIso(row.createdAt),
    };
  }

  private mapPilot(row: PilotRow, projectName: string | null): PilotRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      pilotDate: row.pilotDate,
      participants: row.participants ?? null,
      solutionVersion: row.solutionVersion ?? null,
      scale: row.scale ?? null,
      equipment: row.equipment ?? null,
      keyProcess: row.keyProcess ?? null,
      criteria: row.criteria ?? null,
      processRecord: row.processRecord ?? null,
      outputBatch: row.outputBatch ?? null,
      anomaly: row.anomaly ?? null,
      corrective: row.corrective ?? null,
      performanceResult: row.performanceResult ?? null,
      labComparison: row.labComparison ?? null,
      reportNote: row.reportNote ?? null,
      isDemo: row.isDemo,
      createdAt: asIso(row.createdAt),
    };
  }

  private async getTemplate(id: string): Promise<TemplateRecord> {
    const rows = await this.db
      .select()
      .from(rdTemplates)
      .where(eq(rdTemplates.id, id))
      .limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('模板不存在');
    return this.mapTemplate(row);
  }

  private async getSolution(id: string): Promise<SolutionRecord> {
    const rows = await this.db
      .select()
      .from(rdSolutions)
      .where(eq(rdSolutions.id, id))
      .limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('技术方案不存在');
    const projects = await this.loadProjects([row.projectId]);
    return this.mapSolution(row, projects.get(row.projectId)?.name ?? null);
  }

  private async getMaterial(id: string): Promise<MaterialRecord> {
    const rows = await this.db
      .select()
      .from(rdMaterials)
      .where(eq(rdMaterials.id, id))
      .limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('材料档案不存在');
    const projectIds = row.projectId ? [row.projectId] : [];
    const projects = await this.loadProjects(projectIds);
    return this.mapMaterial(row, projects);
  }

  private async getSample(id: string): Promise<SampleRecord> {
    const rows = await this.db
      .select()
      .from(rdSamples)
      .where(eq(rdSamples.id, id))
      .limit(1);
    const row = rows[0];
    if (!row) throw new NotFoundException('样品不存在');
    const [projects, eventCounts] = await Promise.all([
      this.loadProjects([row.projectId]),
      this.loadSampleEventCounts([row.id]),
    ]);
    return this.mapSample(
      row,
      projects.get(row.projectId)?.name ?? null,
      eventCounts.get(row.id) ?? 0,
    );
  }

  private async nextExperimentCode(): Promise<string> {
    const prefix = `EXP-${compactDate()}-`;
    const rows = await this.db
      .select({ code: rdExperiments.code })
      .from(rdExperiments)
      .where(like(rdExperiments.code, `${prefix}%`));
    return nextSeqCode(prefix, rows.map((row) => row.code));
  }

  private async nextSampleCode(): Promise<string> {
    const prefix = `SMP-${compactDate()}-`;
    const rows = await this.db
      .select({ code: rdSamples.code })
      .from(rdSamples)
      .where(like(rdSamples.code, `${prefix}%`));
    return nextSeqCode(prefix, rows.map((row) => row.code));
  }

  private async nextSolutionCode(): Promise<string> {
    const prefix = `SOL-${currentYear()}-`;
    const rows = await this.db
      .select({ code: rdSolutions.code })
      .from(rdSolutions)
      .where(like(rdSolutions.code, `${prefix}%`));
    return nextSeqCode(prefix, rows.map((row) => row.code));
  }

  private async nextMaterialCode(): Promise<string> {
    const prefix = 'MAT-';
    const rows = await this.db
      .select({ code: rdMaterials.code })
      .from(rdMaterials)
      .where(like(rdMaterials.code, `${prefix}%`));
    return nextSeqCode(prefix, rows.map((row) => row.code));
  }

  private async nextTemplateCode(category: TemplateCategory): Promise<string> {
    const prefix = `TPL-${TEMPLATE_CATEGORY_ABBR[category]}-`;
    const rows = await this.db
      .select({ code: rdTemplates.code })
      .from(rdTemplates)
      .where(like(rdTemplates.code, `${prefix}%`));
    return nextSeqCode(prefix, rows.map((row) => row.code));
  }
}
