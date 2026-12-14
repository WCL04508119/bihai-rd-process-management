/* 验证 / 标准 / 中试 / 检测 / 试用 / 附件 —— 业务逻辑 */

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  and,
  count,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  isNull,
  like,
  lt,
  lte,
  ne,
  or,
  type SQL,
} from 'drizzle-orm';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import type {
  ApplicationRecord,
  FileCategory,
  FileRecord,
  FileStatus,
  InspectionRecord,
  InspectionValue,
  PageResult,
  PilotRecord,
  QualifiedResult,
  StandardRecord,
  StandardStatus,
  ValidationRecord,
} from '@shared/api.interface';
import { isFileCategory, isFileStatus } from '@shared/api.interface';
import {
  rdApplications,
  rdFiles,
  rdInspections,
  rdPilots,
  rdProjectDocSlots,
  rdProjects,
  rdStandards,
  rdValidations,
} from '@server/database/schema';
import { writeAuditLog } from '@server/common/rd-audit';
import type {
  ApplicationListQueryDto,
  BatchFileUpdateDto,
  CreateApplicationDto,
  CreateFileDto,
  CreateInspectionDto,
  CreatePilotDto,
  CreateStandardDto,
  CreateValidationDto,
  FileListQueryDto,
  InspectionListQueryDto,
  PilotListQueryDto,
  StandardListQueryDto,
  UpdateApplicationDto,
  UpdateFileDto,
  UpdateInspectionDto,
  UpdatePilotDto,
  UpdateStandardDto,
  UpdateValidationDto,
  ValidationListQueryDto,
} from './quality.dto';

export interface Actor {
  id: string;
  name: string | null;
}

interface Paging {
  page: number;
  pageSize: number;
  offset: number;
}

const CODE_SEQ_WIDTH = 3;
const EXPIRING_WINDOW_DAYS = 30;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const toDateOnly = (date: Date): string => date.toISOString().slice(0, 10);

const shiftDays = (dateOnly: string, days: number): string => {
  const base: Date = new Date(`${dateOnly}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return toDateOnly(base);
};

const parseInspectionValues = (value: unknown): InspectionValue[] | null => {
  if (!Array.isArray(value)) return null;
  const items: InspectionValue[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const record: Record<string, unknown> = entry as Record<string, unknown>;
    const name: string = typeof record.name === 'string' ? record.name : '';
    const measured: string = typeof record.value === 'string' ? record.value : '';
    if (name === '' && measured === '') continue;
    const item: InspectionValue = { name, value: measured };
    if (typeof record.unit === 'string') item.unit = record.unit;
    if (typeof record.conclusion === 'string') item.conclusion = record.conclusion;
    items.push(item);
  }
  return items;
};

@Injectable()
export class QualityService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  // ============================== 内部验证 ==============================

  async listValidations(query: ValidationListQueryDto): Promise<PageResult<ValidationRecord>> {
    const paging: Paging = this.paging(query);
    const conditions: SQL[] = [];
    if (query.projectId) conditions.push(eq(rdValidations.projectId, query.projectId));
    if (query.status) conditions.push(eq(rdValidations.qualified, query.status));
    if (query.keyword) {
      const keyword: string = `%${query.keyword}%`;
      const matched = or(
        ilike(rdValidations.code, keyword),
        ilike(rdValidations.sampleCode, keyword),
        ilike(rdValidations.method, keyword),
      );
      if (matched) conditions.push(matched);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totals]: [
      { record: typeof rdValidations.$inferSelect; projectName: string | null }[],
      { total: number }[],
    ] = await Promise.all([
      this.db
        .select({ record: rdValidations, projectName: rdProjects.name })
        .from(rdValidations)
        .leftJoin(rdProjects, eq(rdValidations.projectId, rdProjects.id))
        .where(whereClause)
        .orderBy(desc(rdValidations.createdAt))
        .limit(paging.pageSize)
        .offset(paging.offset),
      this.db.select({ total: count() }).from(rdValidations).where(whereClause),
    ]);

    return {
      items: rows.map((row: { record: typeof rdValidations.$inferSelect; projectName: string | null }) =>
        this.toValidationRecord(row.record, row.projectName ?? null),
      ),
      total: totals[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createValidation(dto: CreateValidationDto, actor: Actor): Promise<ValidationRecord> {
    const year: string = this.businessToday().slice(0, 4);
    const base: string = `VAL-${year}-`;
    const code: string = await this.nextCode(
      () =>
        this.db
          .select({ code: rdValidations.code })
          .from(rdValidations)
          .where(like(rdValidations.code, `${base}%`)),
      base,
    );

    const inserted: (typeof rdValidations.$inferSelect)[] = await this.db
      .insert(rdValidations)
      .values({
        code,
        projectId: dto.projectId,
        sampleCode: dto.sampleCode ?? null,
        plan: dto.plan ?? null,
        method: dto.method ?? null,
        equipment: dto.equipment ?? null,
        testerId: dto.testerId ?? null,
        testerName: dto.testerName ?? null,
        testedAt: dto.testedAt,
        standardId: dto.standardId ?? null,
        standardLabel: dto.standardLabel ?? null,
        targetValue: dto.targetValue ?? null,
        measuredValue: dto.measuredValue ?? null,
        unit: dto.unit ?? null,
        uncertainty: dto.uncertainty ?? null,
        anomaly: dto.anomaly ?? null,
        qualified: dto.qualified ?? 'unknown',
        fileNote: dto.fileNote ?? null,
      })
      .returning();

    const row = inserted[0];
    if (!row) throw new ConflictException('验证记录创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'validation',
      objectId: row.id,
      objectLabel: row.code,
      action: 'create',
      fieldSummary: '新增内部验证记录',
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toValidationRecord(row, names.get(row.projectId) ?? null);
  }

  async updateValidation(
    id: string,
    dto: UpdateValidationDto,
    actor: Actor,
  ): Promise<ValidationRecord> {
    const patch: Partial<typeof rdValidations.$inferInsert> = {};
    if (dto.projectId !== undefined) patch.projectId = dto.projectId;
    if (dto.sampleCode !== undefined) patch.sampleCode = dto.sampleCode;
    if (dto.plan !== undefined) patch.plan = dto.plan;
    if (dto.method !== undefined) patch.method = dto.method;
    if (dto.equipment !== undefined) patch.equipment = dto.equipment;
    if (dto.testerId !== undefined) patch.testerId = dto.testerId;
    if (dto.testerName !== undefined) patch.testerName = dto.testerName;
    if (dto.testedAt !== undefined) patch.testedAt = dto.testedAt;
    if (dto.standardId !== undefined) patch.standardId = dto.standardId;
    if (dto.standardLabel !== undefined) patch.standardLabel = dto.standardLabel;
    if (dto.targetValue !== undefined) patch.targetValue = dto.targetValue;
    if (dto.measuredValue !== undefined) patch.measuredValue = dto.measuredValue;
    if (dto.unit !== undefined) patch.unit = dto.unit;
    if (dto.uncertainty !== undefined) patch.uncertainty = dto.uncertainty;
    if (dto.anomaly !== undefined) patch.anomaly = dto.anomaly;
    if (dto.qualified !== undefined) patch.qualified = dto.qualified;
    if (dto.fileNote !== undefined) patch.fileNote = dto.fileNote;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updated: (typeof rdValidations.$inferSelect)[] = await this.db
      .update(rdValidations)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(rdValidations.id, id))
      .returning();
    const row = updated[0];
    if (!row) throw new NotFoundException('验证记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'validation',
      objectId: row.id,
      objectLabel: row.code,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toValidationRecord(row, names.get(row.projectId) ?? null);
  }

  // ============================== 标准资料库 ==============================

  async listStandards(query: StandardListQueryDto): Promise<PageResult<StandardRecord>> {
    const paging: Paging = this.paging(query);
    const conditions: SQL[] = [];
    if (query.keyword) {
      const keyword: string = `%${query.keyword}%`;
      const matched = or(
        ilike(rdStandards.code, keyword),
        ilike(rdStandards.name, keyword),
        ilike(rdStandards.scope, keyword),
      );
      if (matched) conditions.push(matched);
    }
    if (query.status) {
      const statusCondition = this.standardStatusWhere(query.status);
      if (statusCondition) conditions.push(statusCondition);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totals]: [(typeof rdStandards.$inferSelect)[], { total: number }[]] =
      await Promise.all([
        this.db
          .select()
          .from(rdStandards)
          .where(whereClause)
          .orderBy(desc(rdStandards.createdAt))
          .limit(paging.pageSize)
          .offset(paging.offset),
        this.db.select({ total: count() }).from(rdStandards).where(whereClause),
      ]);

    return {
      items: rows.map((row: typeof rdStandards.$inferSelect) => this.toStandardRecord(row)),
      total: totals[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createStandard(dto: CreateStandardDto, actor: Actor): Promise<StandardRecord> {
    const providedCode: string = dto.code.trim();
    const code: string =
      providedCode === ''
        ? await this.nextCode(
            () =>
              this.db
                .select({ code: rdStandards.code })
                .from(rdStandards)
                .where(like(rdStandards.code, 'STD-%')),
            'STD-',
          )
        : providedCode;

    const duplicated = await this.db
      .select({ id: rdStandards.id })
      .from(rdStandards)
      .where(eq(rdStandards.code, code))
      .limit(1);
    if (duplicated.length > 0) {
      throw new ConflictException(`标准编号 ${code} 已存在`);
    }

    const inserted: (typeof rdStandards.$inferSelect)[] = await this.db
      .insert(rdStandards)
      .values({
        code,
        name: dto.name,
        version: dto.version ?? null,
        scope: dto.scope ?? null,
        status: dto.status ?? 'valid',
        methods: dto.methods ?? null,
        sourceUrl: dto.sourceUrl ?? null,
        projectIds: dto.projectIds ?? [],
        changeNote: dto.changeNote ?? null,
        effectiveAt: dto.effectiveAt ?? null,
        expireAt: dto.expireAt ?? null,
      })
      .returning();
    const row = inserted[0];
    if (!row) throw new ConflictException('标准资料创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'standard',
      objectId: row.id,
      objectLabel: row.code,
      action: 'create',
      fieldSummary: '新增标准资料',
      operatorId: actor.id,
      operatorName: actor.name,
    });

    return this.toStandardRecord(row);
  }

  async updateStandard(
    id: string,
    dto: UpdateStandardDto,
    actor: Actor,
  ): Promise<StandardRecord> {
    const patch: Partial<typeof rdStandards.$inferInsert> = {};
    if (dto.code !== undefined) patch.code = dto.code;
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.version !== undefined) patch.version = dto.version;
    if (dto.scope !== undefined) patch.scope = dto.scope;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.methods !== undefined) patch.methods = dto.methods;
    if (dto.sourceUrl !== undefined) patch.sourceUrl = dto.sourceUrl;
    if (dto.projectIds !== undefined) patch.projectIds = dto.projectIds;
    if (dto.changeNote !== undefined) patch.changeNote = dto.changeNote;
    if (dto.effectiveAt !== undefined) patch.effectiveAt = dto.effectiveAt;
    if (dto.expireAt !== undefined) patch.expireAt = dto.expireAt;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    if (patch.code) {
      const duplicated = await this.db
        .select({ id: rdStandards.id })
        .from(rdStandards)
        .where(and(eq(rdStandards.code, patch.code), ne(rdStandards.id, id)))
        .limit(1);
      if (duplicated.length > 0) {
        throw new ConflictException(`标准编号 ${patch.code} 已存在`);
      }
    }

    const updated: (typeof rdStandards.$inferSelect)[] = await this.db
      .update(rdStandards)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(rdStandards.id, id))
      .returning();
    const row = updated[0];
    if (!row) throw new NotFoundException('标准资料不存在');

    await writeAuditLog(this.db, {
      objectType: 'standard',
      objectId: row.id,
      objectLabel: row.code,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    return this.toStandardRecord(row);
  }

  // ============================== 中试 ==============================

  async listPilots(query: PilotListQueryDto): Promise<PageResult<PilotRecord>> {
    const paging: Paging = this.paging(query);
    const conditions: SQL[] = [];
    if (query.projectId) conditions.push(eq(rdPilots.projectId, query.projectId));
    if (query.keyword) {
      const keyword: string = `%${query.keyword}%`;
      const matched = or(
        ilike(rdPilots.code, keyword),
        ilike(rdPilots.equipment, keyword),
        ilike(rdPilots.outputBatch, keyword),
        ilike(rdPilots.solutionVersion, keyword),
      );
      if (matched) conditions.push(matched);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totals]: [
      { record: typeof rdPilots.$inferSelect; projectName: string | null }[],
      { total: number }[],
    ] = await Promise.all([
      this.db
        .select({ record: rdPilots, projectName: rdProjects.name })
        .from(rdPilots)
        .leftJoin(rdProjects, eq(rdPilots.projectId, rdProjects.id))
        .where(whereClause)
        .orderBy(desc(rdPilots.createdAt))
        .limit(paging.pageSize)
        .offset(paging.offset),
      this.db.select({ total: count() }).from(rdPilots).where(whereClause),
    ]);

    return {
      items: rows.map((row: { record: typeof rdPilots.$inferSelect; projectName: string | null }) =>
        this.toPilotRecord(row.record, row.projectName ?? null),
      ),
      total: totals[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createPilot(dto: CreatePilotDto, actor: Actor): Promise<PilotRecord> {
    const year: string = this.businessToday().slice(0, 4);
    const base: string = `PIL-${year}-`;
    const code: string = await this.nextCode(
      () =>
        this.db
          .select({ code: rdPilots.code })
          .from(rdPilots)
          .where(like(rdPilots.code, `${base}%`)),
      base,
    );

    const inserted: (typeof rdPilots.$inferSelect)[] = await this.db
      .insert(rdPilots)
      .values({
        code,
        projectId: dto.projectId,
        pilotDate: dto.pilotDate,
        participants: dto.participants ?? null,
        solutionVersion: dto.solutionVersion ?? null,
        scale: dto.scale ?? null,
        equipment: dto.equipment ?? null,
        keyProcess: dto.keyProcess ?? null,
        criteria: dto.criteria ?? null,
        processRecord: dto.processRecord ?? null,
        outputBatch: dto.outputBatch ?? null,
        anomaly: dto.anomaly ?? null,
        corrective: dto.corrective ?? null,
        performanceResult: dto.performanceResult ?? null,
        labComparison: dto.labComparison ?? null,
        reportNote: dto.reportNote ?? null,
      })
      .returning();
    const row = inserted[0];
    if (!row) throw new ConflictException('中试记录创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'pilot',
      objectId: row.id,
      objectLabel: row.code,
      action: 'create',
      fieldSummary: '新增中试记录',
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toPilotRecord(row, names.get(row.projectId) ?? null);
  }

  async updatePilot(id: string, dto: UpdatePilotDto, actor: Actor): Promise<PilotRecord> {
    const patch: Partial<typeof rdPilots.$inferInsert> = {};
    if (dto.projectId !== undefined) patch.projectId = dto.projectId;
    if (dto.pilotDate !== undefined) patch.pilotDate = dto.pilotDate;
    if (dto.participants !== undefined) patch.participants = dto.participants;
    if (dto.solutionVersion !== undefined) patch.solutionVersion = dto.solutionVersion;
    if (dto.scale !== undefined) patch.scale = dto.scale;
    if (dto.equipment !== undefined) patch.equipment = dto.equipment;
    if (dto.keyProcess !== undefined) patch.keyProcess = dto.keyProcess;
    if (dto.criteria !== undefined) patch.criteria = dto.criteria;
    if (dto.processRecord !== undefined) patch.processRecord = dto.processRecord;
    if (dto.outputBatch !== undefined) patch.outputBatch = dto.outputBatch;
    if (dto.anomaly !== undefined) patch.anomaly = dto.anomaly;
    if (dto.corrective !== undefined) patch.corrective = dto.corrective;
    if (dto.performanceResult !== undefined) patch.performanceResult = dto.performanceResult;
    if (dto.labComparison !== undefined) patch.labComparison = dto.labComparison;
    if (dto.reportNote !== undefined) patch.reportNote = dto.reportNote;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updated: (typeof rdPilots.$inferSelect)[] = await this.db
      .update(rdPilots)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(rdPilots.id, id))
      .returning();
    const row = updated[0];
    if (!row) throw new NotFoundException('中试记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'pilot',
      objectId: row.id,
      objectLabel: row.code,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toPilotRecord(row, names.get(row.projectId) ?? null);
  }

  // ============================== 第三方检测 ==============================

  async listInspections(
    query: InspectionListQueryDto,
  ): Promise<PageResult<InspectionRecord>> {
    const paging: Paging = this.paging(query);
    const conditions: SQL[] = [];
    if (query.projectId) conditions.push(eq(rdInspections.projectId, query.projectId));
    if (query.status) conditions.push(eq(rdInspections.conclusion, query.status));
    if (query.keyword) {
      const keyword: string = `%${query.keyword}%`;
      const matched = or(
        ilike(rdInspections.code, keyword),
        ilike(rdInspections.sampleCode, keyword),
        ilike(rdInspections.agency, keyword),
        ilike(rdInspections.reportNo, keyword),
      );
      if (matched) conditions.push(matched);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totals]: [
      { record: typeof rdInspections.$inferSelect; projectName: string | null }[],
      { total: number }[],
    ] = await Promise.all([
      this.db
        .select({ record: rdInspections, projectName: rdProjects.name })
        .from(rdInspections)
        .leftJoin(rdProjects, eq(rdInspections.projectId, rdProjects.id))
        .where(whereClause)
        .orderBy(desc(rdInspections.createdAt))
        .limit(paging.pageSize)
        .offset(paging.offset),
      this.db.select({ total: count() }).from(rdInspections).where(whereClause),
    ]);

    return {
      items: rows.map(
        (row: { record: typeof rdInspections.$inferSelect; projectName: string | null }) =>
          this.toInspectionRecord(row.record, row.projectName ?? null),
      ),
      total: totals[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createInspection(dto: CreateInspectionDto, actor: Actor): Promise<InspectionRecord> {
    if (dto.reinspectionOf) {
      await this.assertInspectionExists(dto.reinspectionOf);
    }
    const year: string = this.businessToday().slice(0, 4);
    const base: string = `INS-${year}-`;
    const code: string = await this.nextCode(
      () =>
        this.db
          .select({ code: rdInspections.code })
          .from(rdInspections)
          .where(like(rdInspections.code, `${base}%`)),
      base,
    );

    const inserted: (typeof rdInspections.$inferSelect)[] = await this.db
      .insert(rdInspections)
      .values({
        code,
        projectId: dto.projectId,
        sampleCode: dto.sampleCode ?? null,
        agency: dto.agency,
        agencyQualification: dto.agencyQualification ?? null,
        sentAt: dto.sentAt ?? null,
        standard: dto.standard ?? null,
        requirement: dto.requirement ?? null,
        expectedAt: dto.expectedAt ?? null,
        fee: dto.fee ?? null,
        handlerId: dto.handlerId ?? null,
        handlerName: dto.handlerName ?? null,
        reportNo: dto.reportNo ?? null,
        issuer: dto.issuer ?? null,
        reportDate: dto.reportDate ?? null,
        reportValues: dto.reportValues ?? null,
        conclusion: dto.conclusion ?? 'pending',
        rectification: dto.rectification ?? null,
        reinspectionOf: dto.reinspectionOf ?? null,
        reportNote: dto.reportNote ?? null,
      })
      .returning();
    const row = inserted[0];
    if (!row) throw new ConflictException('检测记录创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'inspection',
      objectId: row.id,
      objectLabel: row.code,
      action: 'create',
      fieldSummary: '新增第三方检测记录',
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toInspectionRecord(row, names.get(row.projectId) ?? null);
  }

  async updateInspection(
    id: string,
    dto: UpdateInspectionDto,
    actor: Actor,
  ): Promise<InspectionRecord> {
    if (dto.reinspectionOf !== undefined && dto.reinspectionOf !== null) {
      await this.assertInspectionExists(dto.reinspectionOf);
    }

    const patch: Partial<typeof rdInspections.$inferInsert> = {};
    if (dto.projectId !== undefined) patch.projectId = dto.projectId;
    if (dto.sampleCode !== undefined) patch.sampleCode = dto.sampleCode;
    if (dto.agency !== undefined) patch.agency = dto.agency;
    if (dto.agencyQualification !== undefined) {
      patch.agencyQualification = dto.agencyQualification;
    }
    if (dto.sentAt !== undefined) patch.sentAt = dto.sentAt;
    if (dto.standard !== undefined) patch.standard = dto.standard;
    if (dto.requirement !== undefined) patch.requirement = dto.requirement;
    if (dto.expectedAt !== undefined) patch.expectedAt = dto.expectedAt;
    if (dto.fee !== undefined) patch.fee = dto.fee;
    if (dto.handlerId !== undefined) patch.handlerId = dto.handlerId;
    if (dto.handlerName !== undefined) patch.handlerName = dto.handlerName;
    if (dto.reportNo !== undefined) patch.reportNo = dto.reportNo;
    if (dto.issuer !== undefined) patch.issuer = dto.issuer;
    if (dto.reportDate !== undefined) patch.reportDate = dto.reportDate;
    if (dto.reportValues !== undefined) patch.reportValues = dto.reportValues;
    if (dto.conclusion !== undefined) patch.conclusion = dto.conclusion;
    if (dto.rectification !== undefined) patch.rectification = dto.rectification;
    if (dto.reinspectionOf !== undefined) patch.reinspectionOf = dto.reinspectionOf;
    if (dto.reportNote !== undefined) patch.reportNote = dto.reportNote;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updated: (typeof rdInspections.$inferSelect)[] = await this.db
      .update(rdInspections)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(rdInspections.id, id))
      .returning();
    const row = updated[0];
    if (!row) throw new NotFoundException('检测记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'inspection',
      objectId: row.id,
      objectLabel: row.code,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toInspectionRecord(row, names.get(row.projectId) ?? null);
  }

  // ============================== 客户试用 / 应用 ==============================

  async listApplications(
    query: ApplicationListQueryDto,
  ): Promise<PageResult<ApplicationRecord>> {
    const paging: Paging = this.paging(query);
    const conditions: SQL[] = [];
    if (query.projectId) conditions.push(eq(rdApplications.projectId, query.projectId));
    if (query.keyword) {
      const keyword: string = `%${query.keyword}%`;
      const matched = or(
        ilike(rdApplications.code, keyword),
        ilike(rdApplications.customer, keyword),
        ilike(rdApplications.site, keyword),
        ilike(rdApplications.product, keyword),
      );
      if (matched) conditions.push(matched);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totals]: [
      { record: typeof rdApplications.$inferSelect; projectName: string | null }[],
      { total: number }[],
    ] = await Promise.all([
      this.db
        .select({ record: rdApplications, projectName: rdProjects.name })
        .from(rdApplications)
        .leftJoin(rdProjects, eq(rdApplications.projectId, rdProjects.id))
        .where(whereClause)
        .orderBy(desc(rdApplications.createdAt))
        .limit(paging.pageSize)
        .offset(paging.offset),
      this.db.select({ total: count() }).from(rdApplications).where(whereClause),
    ]);

    return {
      items: rows.map(
        (row: { record: typeof rdApplications.$inferSelect; projectName: string | null }) =>
          this.toApplicationRecord(row.record, row.projectName ?? null),
      ),
      total: totals[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createApplication(
    dto: CreateApplicationDto,
    actor: Actor,
  ): Promise<ApplicationRecord> {
    const year: string = this.businessToday().slice(0, 4);
    const base: string = `APP-${year}-`;
    const code: string = await this.nextCode(
      () =>
        this.db
          .select({ code: rdApplications.code })
          .from(rdApplications)
          .where(like(rdApplications.code, `${base}%`)),
      base,
    );

    const inserted: (typeof rdApplications.$inferSelect)[] = await this.db
      .insert(rdApplications)
      .values({
        code,
        projectId: dto.projectId,
        customer: dto.customer,
        site: dto.site ?? null,
        product: dto.product ?? null,
        sampleCode: dto.sampleCode ?? null,
        solutionVersion: dto.solutionVersion ?? null,
        conditions: dto.conditions ?? null,
        appliedAt: dto.appliedAt,
        method: dto.method ?? null,
        handlerId: dto.handlerId ?? null,
        handlerName: dto.handlerName ?? null,
        followUpAt: dto.followUpAt ?? null,
        evidenceNote: dto.evidenceNote ?? null,
        customerFeedback: dto.customerFeedback ?? null,
        effectTracking: dto.effectTracking ?? null,
        isCase: dto.isCase ?? false,
        caseSummary: dto.caseSummary ?? null,
      })
      .returning();
    const row = inserted[0];
    if (!row) throw new ConflictException('试用记录创建失败，请重试');

    await writeAuditLog(this.db, {
      objectType: 'application',
      objectId: row.id,
      objectLabel: row.code,
      action: 'create',
      fieldSummary: '新增客户试用记录',
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toApplicationRecord(row, names.get(row.projectId) ?? null);
  }

  async updateApplication(
    id: string,
    dto: UpdateApplicationDto,
    actor: Actor,
  ): Promise<ApplicationRecord> {
    const patch: Partial<typeof rdApplications.$inferInsert> = {};
    if (dto.projectId !== undefined) patch.projectId = dto.projectId;
    if (dto.customer !== undefined) patch.customer = dto.customer;
    if (dto.site !== undefined) patch.site = dto.site;
    if (dto.product !== undefined) patch.product = dto.product;
    if (dto.sampleCode !== undefined) patch.sampleCode = dto.sampleCode;
    if (dto.solutionVersion !== undefined) patch.solutionVersion = dto.solutionVersion;
    if (dto.conditions !== undefined) patch.conditions = dto.conditions;
    if (dto.appliedAt !== undefined) patch.appliedAt = dto.appliedAt;
    if (dto.method !== undefined) patch.method = dto.method;
    if (dto.handlerId !== undefined) patch.handlerId = dto.handlerId;
    if (dto.handlerName !== undefined) patch.handlerName = dto.handlerName;
    if (dto.followUpAt !== undefined) patch.followUpAt = dto.followUpAt;
    if (dto.evidenceNote !== undefined) patch.evidenceNote = dto.evidenceNote;
    if (dto.customerFeedback !== undefined) patch.customerFeedback = dto.customerFeedback;
    if (dto.effectTracking !== undefined) patch.effectTracking = dto.effectTracking;
    if (dto.isCase !== undefined) patch.isCase = dto.isCase;
    if (dto.caseSummary !== undefined) patch.caseSummary = dto.caseSummary;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updated: (typeof rdApplications.$inferSelect)[] = await this.db
      .update(rdApplications)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(rdApplications.id, id))
      .returning();
    const row = updated[0];
    if (!row) throw new NotFoundException('试用记录不存在');

    await writeAuditLog(this.db, {
      objectType: 'application',
      objectId: row.id,
      objectLabel: row.code,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const names = await this.loadProjectNames([row.projectId]);
    return this.toApplicationRecord(row, names.get(row.projectId) ?? null);
  }

  // ============================== 附件 ==============================

  async listFiles(query: FileListQueryDto): Promise<PageResult<FileRecord>> {
    const paging: Paging = this.paging(query);
    const conditions: SQL[] = [];
    if (query.projectId) conditions.push(eq(rdFiles.projectId, query.projectId));
    if (query.ownerType) conditions.push(eq(rdFiles.ownerType, query.ownerType));
    if (query.ownerId) conditions.push(eq(rdFiles.ownerId, query.ownerId));
    if (query.category) conditions.push(eq(rdFiles.category, query.category));
    if (query.keyword) conditions.push(ilike(rdFiles.name, `%${query.keyword}%`));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totals]: [(typeof rdFiles.$inferSelect)[], { total: number }[]] =
      await Promise.all([
        this.db
          .select()
          .from(rdFiles)
          .where(whereClause)
          .orderBy(desc(rdFiles.uploadedAt), desc(rdFiles.createdAt))
          .limit(paging.pageSize)
          .offset(paging.offset),
        this.db.select({ total: count() }).from(rdFiles).where(whereClause),
      ]);

    return {
      items: rows.map((row: typeof rdFiles.$inferSelect) => this.toFileRecord(row)),
      total: totals[0]?.total ?? 0,
      page: paging.page,
      pageSize: paging.pageSize,
    };
  }

  async createFile(dto: CreateFileDto, actor: Actor): Promise<FileRecord> {
    const fileStatus: FileStatus = dto.fileStatus ?? 'provided';
    const inserted: (typeof rdFiles.$inferSelect)[] = await this.db
      .insert(rdFiles)
      .values({
        projectId: dto.projectId ?? null,
        ownerType: dto.ownerType,
        ownerId: dto.ownerId ?? null,
        ownerLabel: dto.ownerLabel ?? null,
        category: dto.category,
        stage: dto.stage ?? null,
        name: dto.name,
        size: dto.size,
        mime: dto.mime ?? null,
        ext: dto.ext ?? null,
        url: dto.url ?? null,
        bucketId: dto.bucketId ?? null,
        filePath: dto.filePath ?? null,
        fileStatus,
        note: dto.note ?? null,
        actualDate: dto.actualDate ?? null,
        period: dto.period ?? null,
        source: dto.source ?? null,
        uploaderId: actor.id,
        uploaderName: actor.name,
        uploadedAt: new Date(),
        checksum: dto.checksum ?? null,
        version: 1,
      })
      .returning();
    const row = inserted[0];
    if (!row) throw new ConflictException('附件记录创建失败，请重试');

    if (row.projectId) {
      if (fileStatus === 'provided') {
        await this.syncProjectDocState(row.projectId);
      } else {
        await this.touchProjectActivity(row.projectId);
      }
    }

    await writeAuditLog(this.db, {
      objectType: 'file',
      objectId: row.id,
      objectLabel: row.name,
      action: 'create',
      fieldSummary: `上传附件（${row.category}）`,
      operatorId: actor.id,
      operatorName: actor.name,
    });

    return this.toFileRecord(row);
  }

  async updateFile(id: string, dto: UpdateFileDto, actor: Actor): Promise<FileRecord> {
    const patch: Partial<typeof rdFiles.$inferInsert> = {};
    if (dto.category !== undefined) patch.category = dto.category;
    if (dto.stage !== undefined) patch.stage = dto.stage;
    if (dto.fileStatus !== undefined) patch.fileStatus = dto.fileStatus;
    if (dto.note !== undefined) patch.note = dto.note;
    if (dto.actualDate !== undefined) patch.actualDate = dto.actualDate;
    if (dto.period !== undefined) patch.period = dto.period;
    if (dto.source !== undefined) patch.source = dto.source;
    if (dto.ownerLabel !== undefined) patch.ownerLabel = dto.ownerLabel;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updated: (typeof rdFiles.$inferSelect)[] = await this.db
      .update(rdFiles)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(rdFiles.id, id))
      .returning();
    const row = updated[0];
    if (!row) throw new NotFoundException('附件不存在');

    if (row.projectId) {
      await this.syncProjectDocState(row.projectId);
    }

    await writeAuditLog(this.db, {
      objectType: 'file',
      objectId: row.id,
      objectLabel: row.name,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    return this.toFileRecord(row);
  }

  async deleteFile(id: string, actor: Actor): Promise<{ success: boolean }> {
    const existing = await this.db
      .select()
      .from(rdFiles)
      .where(eq(rdFiles.id, id))
      .limit(1);
    const row = existing[0];
    if (!row) throw new NotFoundException('附件不存在');

    await writeAuditLog(this.db, {
      objectType: 'file',
      objectId: row.id,
      objectLabel: row.name,
      action: 'delete',
      fieldSummary: `删除附件（${row.category}）`,
      oldValue: `${row.name}${row.ownerLabel ? ` / ${row.ownerLabel}` : ''}`,
      operatorId: actor.id,
      operatorName: actor.name,
    });

    const deleted = await this.db
      .delete(rdFiles)
      .where(eq(rdFiles.id, id))
      .returning({ id: rdFiles.id });
    if (deleted.length === 0) throw new NotFoundException('附件不存在');

    return { success: true };
  }

  async batchUpdateFiles(
    dto: BatchFileUpdateDto,
    actor: Actor,
  ): Promise<FileRecord[]> {
    const fileIds: string[] = Array.from(new Set(dto.fileIds));
    if (fileIds.length === 0) throw new BadRequestException('请选择需要更新的附件');

    const existing: (typeof rdFiles.$inferSelect)[] = await this.db
      .select()
      .from(rdFiles)
      .where(inArray(rdFiles.id, fileIds));
    if (existing.length === 0) throw new NotFoundException('附件不存在');

    const patch: Partial<typeof rdFiles.$inferInsert> = {};
    if (dto.category !== undefined) patch.category = dto.category;
    if (dto.stage !== undefined) patch.stage = dto.stage;
    if (dto.fileStatus !== undefined) patch.fileStatus = dto.fileStatus;
    if (dto.note !== undefined) patch.note = dto.note;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updated: (typeof rdFiles.$inferSelect)[] = await this.db
      .update(rdFiles)
      .set({ ...patch, updatedAt: new Date() })
      .where(inArray(rdFiles.id, fileIds))
      .returning();

    const projectIds: string[] = Array.from(
      new Set(
        updated
          .map((row: typeof rdFiles.$inferSelect) => row.projectId)
          .filter((projectId: string | null): projectId is string => Boolean(projectId)),
      ),
    );
    await Promise.all(
      projectIds.map((projectId: string) => this.syncProjectDocState(projectId)),
    );

    await writeAuditLog(this.db, {
      objectType: 'file',
      objectId: null,
      objectLabel: `批量更新 ${updated.length} 个附件`,
      action: 'update',
      fieldSummary: Object.keys(patch).join(', '),
      operatorId: actor.id,
      operatorName: actor.name,
    });

    return updated.map((row: typeof rdFiles.$inferSelect) => this.toFileRecord(row));
  }

  // ============================== 私有工具 ==============================

  private paging(query: { page?: number; pageSize?: number }): Paging {
    const page: number = query.page && query.page > 0 ? query.page : 1;
    const rawSize: number =
      query.pageSize && query.pageSize > 0 ? query.pageSize : DEFAULT_PAGE_SIZE;
    const pageSize: number = Math.min(rawSize, MAX_PAGE_SIZE);
    return { page, pageSize, offset: (page - 1) * pageSize };
  }

  private businessToday(): string {
    const businessNow: Date = new Date(Date.now() + 8 * 60 * 60 * 1000);
    return toDateOnly(businessNow);
  }

  private async nextCode(
    loadCodes: () => Promise<{ code: string }[]>,
    base: string,
  ): Promise<string> {
    const rows: { code: string }[] = await loadCodes();
    let max: number = 0;
    for (const row of rows) {
      const seq: number = Number.parseInt(row.code.slice(base.length), 10);
      if (Number.isFinite(seq) && seq > max) max = seq;
    }
    return `${base}${String(max + 1).padStart(CODE_SEQ_WIDTH, '0')}`;
  }

  private async loadProjectNames(projectIds: string[]): Promise<Map<string, string>> {
    const ids: string[] = Array.from(
      new Set(projectIds.filter((projectId: string): boolean => Boolean(projectId))),
    );
    const names: Map<string, string> = new Map<string, string>();
    if (ids.length === 0) return names;
    const rows: { id: string; name: string }[] = await this.db
      .select({ id: rdProjects.id, name: rdProjects.name })
      .from(rdProjects)
      .where(inArray(rdProjects.id, ids));
    for (const row of rows) names.set(row.id, row.name);
    return names;
  }

  private async assertInspectionExists(inspectionId: string): Promise<void> {
    const rows = await this.db
      .select({ id: rdInspections.id })
      .from(rdInspections)
      .where(eq(rdInspections.id, inspectionId))
      .limit(1);
    if (rows.length === 0) throw new BadRequestException('关联的原检测报告不存在');
  }

  private standardStatusWhere(status: StandardStatus): SQL | undefined {
    const today: string = this.businessToday();
    const soon: string = shiftDays(today, EXPIRING_WINDOW_DAYS);
    if (status === 'draft') return eq(rdStandards.status, 'draft');
    if (status === 'expired') {
      return and(
        ne(rdStandards.status, 'draft'),
        or(
          and(isNull(rdStandards.expireAt), eq(rdStandards.status, 'expired')),
          lt(rdStandards.expireAt, today),
        ),
      );
    }
    if (status === 'expiring') {
      return and(
        ne(rdStandards.status, 'draft'),
        or(
          and(isNull(rdStandards.expireAt), eq(rdStandards.status, 'expiring')),
          and(gte(rdStandards.expireAt, today), lte(rdStandards.expireAt, soon)),
        ),
      );
    }
    return and(
      ne(rdStandards.status, 'draft'),
      or(
        and(isNull(rdStandards.expireAt), eq(rdStandards.status, 'valid')),
        gt(rdStandards.expireAt, soon),
      ),
    );
  }

  private normalizeStandardStatus(stored: string, expireAt: string | null): StandardStatus {
    if (stored === 'draft') return 'draft';
    if (!expireAt) {
      if (stored === 'expired') return 'expired';
      if (stored === 'expiring') return 'expiring';
      return 'valid';
    }
    const today: string = this.businessToday();
    if (expireAt < today) return 'expired';
    if (expireAt <= shiftDays(today, EXPIRING_WINDOW_DAYS)) return 'expiring';
    return 'valid';
  }

  private async touchProjectActivity(projectId: string): Promise<void> {
    await this.db
      .update(rdProjects)
      .set({ lastActivityAt: new Date() })
      .where(eq(rdProjects.id, projectId));
  }

  /**
   * 按项目现有「已提供」附件重算资料槽与齐套率：
   * 有同类附件的待补充槽位 → 已上传，再按 已上传/(总数-不适用) 重算 completeness。
   */
  private async syncProjectDocState(projectId: string): Promise<void> {
    const [slots, providedFiles]: [
      (typeof rdProjectDocSlots.$inferSelect)[],
      { category: string }[],
    ] = await Promise.all([
      this.db
        .select()
        .from(rdProjectDocSlots)
        .where(eq(rdProjectDocSlots.projectId, projectId)),
      this.db
        .select({ category: rdFiles.category })
        .from(rdFiles)
        .where(
          and(
            eq(rdFiles.projectId, projectId),
            eq(rdFiles.fileStatus, 'provided'),
            eq(rdFiles.isHistory, false),
          ),
        ),
    ]);

    if (slots.length === 0) {
      await this.touchProjectActivity(projectId);
      return;
    }

    const providedCategories: Set<string> = new Set<string>(
      providedFiles.map((file: { category: string }) => file.category),
    );
    const slotIdsToUpload: string[] = slots
      .filter(
        (slot: typeof rdProjectDocSlots.$inferSelect) =>
          slot.status === 'pending' && providedCategories.has(slot.category),
      )
      .map((slot: typeof rdProjectDocSlots.$inferSelect) => slot.id);

    if (slotIdsToUpload.length > 0) {
      await this.db
        .update(rdProjectDocSlots)
        .set({ status: 'uploaded', updatedAt: new Date() })
        .where(inArray(rdProjectDocSlots.id, slotIdsToUpload));
    }

    const uploadedIds: Set<string> = new Set<string>(slotIdsToUpload);
    const uploadedCount: number = slots.filter(
      (slot: typeof rdProjectDocSlots.$inferSelect) =>
        slot.status === 'uploaded' || uploadedIds.has(slot.id),
    ).length;
    const applicableCount: number = slots.filter(
      (slot: typeof rdProjectDocSlots.$inferSelect) => slot.status !== 'na',
    ).length;
    const completeness: number =
      applicableCount === 0 ? 100 : Math.round((uploadedCount / applicableCount) * 100);

    await this.db
      .update(rdProjects)
      .set({ completeness, lastActivityAt: new Date() })
      .where(eq(rdProjects.id, projectId));
  }

  private toQualifiedResult(value: string): QualifiedResult {
    switch (value) {
      case 'qualified':
      case 'unqualified':
      case 'pending':
      case 'unknown':
        return value;
      default:
        return 'unknown';
    }
  }

  private toValidationRecord(
    row: typeof rdValidations.$inferSelect,
    projectName: string | null,
  ): ValidationRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      sampleCode: row.sampleCode,
      plan: row.plan,
      method: row.method,
      equipment: row.equipment,
      testerId: row.testerId,
      testerName: row.testerName,
      testedAt: row.testedAt,
      standardId: row.standardId,
      standardLabel: row.standardLabel,
      targetValue: row.targetValue,
      measuredValue: row.measuredValue,
      unit: row.unit,
      uncertainty: row.uncertainty,
      anomaly: row.anomaly,
      qualified: this.toQualifiedResult(row.qualified),
      fileNote: row.fileNote,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toStandardRecord(row: typeof rdStandards.$inferSelect): StandardRecord {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      version: row.version,
      scope: row.scope,
      status: this.normalizeStandardStatus(row.status, row.expireAt),
      methods: row.methods,
      sourceUrl: row.sourceUrl,
      projectIds: row.projectIds,
      changeNote: row.changeNote,
      effectiveAt: row.effectiveAt,
      expireAt: row.expireAt,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toPilotRecord(
    row: typeof rdPilots.$inferSelect,
    projectName: string | null,
  ): PilotRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      pilotDate: row.pilotDate,
      participants: row.participants,
      solutionVersion: row.solutionVersion,
      scale: row.scale,
      equipment: row.equipment,
      keyProcess: row.keyProcess,
      criteria: row.criteria,
      processRecord: row.processRecord,
      outputBatch: row.outputBatch,
      anomaly: row.anomaly,
      corrective: row.corrective,
      performanceResult: row.performanceResult,
      labComparison: row.labComparison,
      reportNote: row.reportNote,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toInspectionRecord(
    row: typeof rdInspections.$inferSelect,
    projectName: string | null,
  ): InspectionRecord {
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
      reportValues: parseInspectionValues(row.reportValues),
      conclusion: this.toQualifiedResult(row.conclusion),
      rectification: row.rectification,
      reinspectionOf: row.reinspectionOf,
      reportNote: row.reportNote,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toApplicationRecord(
    row: typeof rdApplications.$inferSelect,
    projectName: string | null,
  ): ApplicationRecord {
    return {
      id: row.id,
      code: row.code,
      projectId: row.projectId,
      projectName,
      customer: row.customer,
      site: row.site,
      product: row.product,
      sampleCode: row.sampleCode,
      solutionVersion: row.solutionVersion,
      conditions: row.conditions,
      appliedAt: row.appliedAt,
      method: row.method,
      handlerId: row.handlerId,
      handlerName: row.handlerName,
      followUpAt: row.followUpAt,
      evidenceNote: row.evidenceNote,
      customerFeedback: row.customerFeedback,
      effectTracking: row.effectTracking,
      isCase: row.isCase,
      caseSummary: row.caseSummary,
      isDemo: row.isDemo,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toFileRecord(row: typeof rdFiles.$inferSelect): FileRecord {
    const category: FileCategory = isFileCategory(row.category) ? row.category : 'other';
    const fileStatus: FileStatus = isFileStatus(row.fileStatus) ? row.fileStatus : 'provided';
    return {
      id: row.id,
      projectId: row.projectId,
      ownerType: row.ownerType,
      ownerId: row.ownerId,
      ownerLabel: row.ownerLabel,
      category,
      stage: row.stage,
      name: row.name,
      size: row.size,
      mime: row.mime,
      ext: row.ext,
      url: row.url,
      bucketId: row.bucketId,
      filePath: row.filePath,
      fileStatus,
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
}
