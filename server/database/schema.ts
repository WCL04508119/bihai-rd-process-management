/* eslint-disable */
/** auto generated, do not edit */
import { sql } from 'drizzle-orm';
import { bigint, boolean, date, index, integer, jsonb, numeric, pgTable, text, uniqueIndex, uuid, varchar, customType } from "drizzle-orm/pg-core"

export const customTimestamptz = customType<{
  data: Date;
  driverData: string;
  config: { precision?: number };
}>({
  dataType(config) {
    const precision = typeof config?.precision !== 'undefined'
      ? ` (${config.precision})`
      : '';
    return `timestamptz${precision}`;
  },
  toDriver(value: Date | string | number) {
    if (value == null) return value as any;
    if (typeof value === 'number') return new Date(value).toISOString();
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString();
    throw new Error('Invalid timestamp value');
  },
  fromDriver(value: string | Date): Date {
    if (value instanceof Date) return value;
    return new Date(value);
  },
});

export const userProfile = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'user_profile';
  },
  toDriver(value: string) {
    return sql`ROW(${value})::user_profile`;
  },
  fromDriver(value: string) {
    const [userId] = value.slice(1, -1).split(',');
    return userId.trim();
  },
});

export type FileAttachment = {
  bucket_id: string;
  file_path: string;
};

export const fileAttachment = customType<{
  data: FileAttachment;
  driverData: string;
}>({
  dataType() {
    return 'file_attachment';
  },
  toDriver(value: FileAttachment) {
    return sql`ROW(${value.bucket_id},${value.file_path})::file_attachment`;
  },
  fromDriver(value: string): FileAttachment {
    const [bucketId, filePath] = value.slice(1, -1).split(',');
    return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
  },
});

export function escapeLiteral(str: string): string {
  return "'" + str.replace(/'/g, "''") + "'";
}

export const userProfileArray = customType<{
  data: string[];
  driverData: string;
}>({
  dataType() {
    return 'user_profile[]';
  },
  toDriver(value: string[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::user_profile[]`;
    }
    const elements = value.map(id => `ROW(${escapeLiteral(id)})::user_profile`).join(',');
    return sql.raw(`ARRAY[${elements}]::user_profile[]`);
  },
  fromDriver(value: string): string[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => m.slice(1, -1).split(',')[0].trim());
  },
});

export const fileAttachmentArray = customType<{
  data: FileAttachment[];
  driverData: string;
}>({
  dataType() {
    return 'file_attachment[]';
  },
  toDriver(value: FileAttachment[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::file_attachment[]`;
    }
    const elements = value.map(f =>
      `ROW(${escapeLiteral(f.bucket_id)},${escapeLiteral(f.file_path)})::file_attachment`
    ).join(',');
    return sql.raw(`ARRAY[${elements}]::file_attachment[]`);
  },
  fromDriver(value: string): FileAttachment[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => {
      const [bucketId, filePath] = m.slice(1, -1).split(',');
      return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
    });
  },
});

export const rdAppSessions = pgTable("rd_app_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: customTimestamptz("expires_at", { precision: 3 }).notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("ux_rd_app_sessions_token").on(table.tokenHash),
  index("idx_rd_app_sessions_user").on(table.userId),
]);

export const rdAppUsers = pgTable("rd_app_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  department: varchar("department", { length: 120 }),
  role: varchar("role", { length: 20 }).notNull().default('member'),
  status: varchar("status", { length: 20 }).notNull().default('active'),
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  lastLoginAt: customTimestamptz("last_login_at", { precision: 3 }),
  passwordUpdatedAt: customTimestamptz("password_updated_at", { precision: 3 }),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("ux_rd_app_users_username").on(table.username),
]);

export const rdAccountEvents = pgTable("rd_account_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  targetUserId: varchar("target_user_id", { length: 64 }),
  targetUserName: varchar("target_user_name", { length: 80 }),
  action: varchar("action", { length: 30 }).notNull(),
  detail: text("detail"),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_account_events_user").on(table.targetUserId),
]);

export const rdSettings = pgTable("rd_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  settingKey: varchar("setting_key", { length: 60 }).notNull().unique(),
  settingValue: text("setting_value"),
  label: varchar("label", { length: 120 }),
  note: text("note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("ux_rd_settings_key").on(table.settingKey),
]);

export const rdAuditLogs = pgTable("rd_audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  objectType: varchar("object_type", { length: 40 }).notNull(),
  objectId: uuid("object_id"),
  objectLabel: varchar("object_label", { length: 200 }),
  action: varchar("action", { length: 30 }).notNull(),
  fieldSummary: varchar("field_summary", { length: 300 }),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  reason: text("reason"),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_audit_object").on(table.objectType, table.objectId),
]);

export const rdKnowledge = pgTable("rd_knowledge", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 200 }).notNull(),
  category: varchar("category", { length: 30 }).notNull().default('document'),
  tags: text("tags").array().notNull().default([]),
  summary: text("summary"),
  content: text("content"),
  sourceProjectId: uuid("source_project_id"),
  sourceLabel: varchar("source_label", { length: 200 }),
  version: integer("version").notNull().default(1),
  status: varchar("status", { length: 20 }).notNull().default('active'),
  visibility: varchar("visibility", { length: 30 }).notNull().default('department'),
  referenceCount: integer("reference_count").notNull().default(0),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_knowledge_category").on(table.category),
]);

export const rdTransfers = pgTable("rd_transfers", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  solutionVersion: varchar("solution_version", { length: 60 }),
  scope: text("scope"),
  process: text("process"),
  materialRequirement: text("material_requirement"),
  inspectionRequirement: text("inspection_requirement"),
  actualStatus: varchar("actual_status", { length: 60 }),
  transferredAt: date("transferred_at"),
  fileNote: text("file_note"),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_transfers_project").on(table.projectId),
]);

export const rdCoreAccessLogs = pgTable("rd_core_access_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  docId: uuid("doc_id").notNull(),
  docTitle: varchar("doc_title", { length: 200 }).notNull(),
  action: varchar("action", { length: 20 }).notNull(),
  userId: varchar("user_id", { length: 64 }),
  userName: varchar("user_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_core_access_doc").on(table.docId),
]);

export const rdCoreDocs = pgTable("rd_core_docs", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  projectId: uuid("project_id"),
  category: varchar("category", { length: 40 }).notNull().default('formula'),
  version: integer("version").notNull().default(1),
  summary: text("summary"),
  content: text("content"),
  visibility: varchar("visibility", { length: 30 }).notNull().default('core_team'),
  allowedUserIds: text("allowed_user_ids").array().notNull().default([]),
  fileNote: text("file_note"),
  ownerId: varchar("owner_id", { length: 64 }),
  ownerName: varchar("owner_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_core_docs_project").on(table.projectId),
]);

export const rdArchives = pgTable("rd_archives", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  archiveNo: varchar("archive_no", { length: 40 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  conclusion: text("conclusion"),
  maturity: varchar("maturity", { length: 60 }),
  resultVersion: varchar("result_version", { length: 60 }),
  unresolved: text("unresolved"),
  closedAt: date("closed_at"),
  reportNote: text("report_note"),
  status: varchar("status", { length: 20 }).notNull().default('draft'),
  archiveCategory: varchar("archive_category", { length: 40 }).default('项目结题'),
  ipInfo: text("ip_info"),
  commercialStatus: varchar("commercial_status", { length: 60 }),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_archives_project").on(table.projectId),
]);

export const rdFiles = pgTable("rd_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id"),
  ownerType: varchar("owner_type", { length: 30 }).notNull(),
  ownerId: uuid("owner_id"),
  ownerLabel: varchar("owner_label", { length: 200 }),
  category: varchar("category", { length: 40 }).notNull().default('other'),
  stage: varchar("stage", { length: 30 }),
  name: varchar("name", { length: 255 }).notNull(),
  size: bigint("size", { mode: 'number' }).notNull().default(0),
  mime: varchar("mime", { length: 120 }),
  ext: varchar("ext", { length: 20 }),
  url: text("url"),
  bucketId: varchar("bucket_id", { length: 120 }),
  filePath: text("file_path"),
  fileStatus: varchar("file_status", { length: 20 }).notNull().default('provided'),
  note: text("note"),
  actualDate: varchar("actual_date", { length: 30 }),
  period: varchar("period", { length: 60 }),
  source: varchar("source", { length: 200 }),
  uploaderId: varchar("uploader_id", { length: 64 }),
  uploaderName: varchar("uploader_name", { length: 80 }),
  uploadedAt: customTimestamptz("uploaded_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  checksum: varchar("checksum", { length: 100 }),
  version: integer("version").notNull().default(1),
  isHistory: boolean("is_history").notNull().default(false),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_files_owner").on(table.ownerType, table.ownerId),
  index("idx_rd_files_project").on(table.projectId),
]);

export const rdApplications = pgTable("rd_applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  projectId: uuid("project_id").notNull(),
  customer: varchar("customer", { length: 200 }).notNull(),
  site: varchar("site", { length: 200 }),
  product: varchar("product", { length: 160 }),
  sampleCode: varchar("sample_code", { length: 60 }),
  solutionVersion: varchar("solution_version", { length: 60 }),
  conditions: text("conditions"),
  appliedAt: date("applied_at").notNull(),
  method: varchar("method", { length: 200 }),
  handlerId: varchar("handler_id", { length: 64 }),
  handlerName: varchar("handler_name", { length: 80 }),
  followUpAt: date("follow_up_at"),
  evidenceNote: text("evidence_note"),
  customerFeedback: text("customer_feedback"),
  effectTracking: text("effect_tracking"),
  isCase: boolean("is_case").notNull().default(false),
  caseSummary: text("case_summary"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_applications_project").on(table.projectId),
]);

export const rdInspections = pgTable("rd_inspections", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  projectId: uuid("project_id").notNull(),
  sampleCode: varchar("sample_code", { length: 60 }),
  agency: varchar("agency", { length: 200 }).notNull(),
  agencyQualification: varchar("agency_qualification", { length: 200 }),
  sentAt: date("sent_at"),
  standard: varchar("standard", { length: 200 }),
  requirement: text("requirement"),
  expectedAt: date("expected_at"),
  fee: numeric("fee"),
  handlerId: varchar("handler_id", { length: 64 }),
  handlerName: varchar("handler_name", { length: 80 }),
  reportNo: varchar("report_no", { length: 80 }),
  issuer: varchar("issuer", { length: 200 }),
  reportDate: date("report_date"),
  /**
   * @type { name: string, unit?: string, value: string, conclusion?: string }[]
   */
  reportValues: jsonb("report_values"),
  conclusion: varchar("conclusion", { length: 20 }).notNull().default('pending'),
  rectification: text("rectification"),
  reinspectionOf: uuid("reinspection_of"),
  reportNote: text("report_note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_inspections_project").on(table.projectId),
]);

export const rdPilots = pgTable("rd_pilots", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  projectId: uuid("project_id").notNull(),
  pilotDate: date("pilot_date").notNull(),
  participants: text("participants"),
  solutionVersion: varchar("solution_version", { length: 60 }),
  scale: varchar("scale", { length: 120 }),
  equipment: varchar("equipment", { length: 200 }),
  keyProcess: text("key_process"),
  criteria: text("criteria"),
  processRecord: text("process_record"),
  outputBatch: varchar("output_batch", { length: 80 }),
  anomaly: text("anomaly"),
  corrective: text("corrective"),
  performanceResult: text("performance_result"),
  labComparison: text("lab_comparison"),
  reportNote: text("report_note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_pilots_project").on(table.projectId),
]);

export const rdStandards = pgTable("rd_standards", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 60 }).notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  version: varchar("version", { length: 40 }),
  scope: text("scope"),
  status: varchar("status", { length: 20 }).notNull().default('valid'),
  methods: text("methods"),
  sourceUrl: text("source_url"),
  projectIds: text("project_ids").array().notNull().default([]),
  changeNote: text("change_note"),
  effectiveAt: date("effective_at"),
  expireAt: date("expire_at"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_standards_status").on(table.status),
]);

export const rdValidations = pgTable("rd_validations", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  projectId: uuid("project_id").notNull(),
  sampleCode: varchar("sample_code", { length: 60 }),
  plan: text("plan"),
  method: varchar("method", { length: 200 }),
  equipment: varchar("equipment", { length: 200 }),
  testerId: varchar("tester_id", { length: 64 }),
  testerName: varchar("tester_name", { length: 80 }),
  testedAt: date("tested_at").notNull(),
  standardId: uuid("standard_id"),
  standardLabel: varchar("standard_label", { length: 160 }),
  targetValue: varchar("target_value", { length: 120 }),
  measuredValue: varchar("measured_value", { length: 120 }),
  unit: varchar("unit", { length: 40 }),
  uncertainty: varchar("uncertainty", { length: 120 }),
  anomaly: text("anomaly"),
  qualified: varchar("qualified", { length: 20 }).notNull().default('unknown'),
  fileNote: text("file_note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_validations_project").on(table.projectId),
]);

export const rdTemplates = pgTable("rd_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  domain: varchar("domain", { length: 30 }).notNull().default('coating'),
  category: varchar("category", { length: 30 }).notNull().default('experiment'),
  version: integer("version").notNull().default(1),
  status: varchar("status", { length: 20 }).notNull().default('active'),
  description: text("description"),
  /**
   * @type { key: string, label: string, type: string, unit?: string, precision?: number, required?: boolean, refRange?: string, qualifiedRule?: string, help?: string }[]
   */
  fields: jsonb("fields"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_templates_category").on(table.category),
]);

export const rdSampleEvents = pgTable("rd_sample_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  sampleId: uuid("sample_id").notNull(),
  eventType: varchar("event_type", { length: 30 }).notNull(),
  occurredAt: date("occurred_at"),
  actorName: varchar("actor_name", { length: 80 }),
  detail: text("detail"),
  relatedType: varchar("related_type", { length: 30 }),
  relatedId: uuid("related_id"),
  relatedLabel: varchar("related_label", { length: 160 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_sample_events_sample").on(table.sampleId),
]);

export const rdSamples = pgTable("rd_samples", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 60 }).notNull().unique(),
  projectId: uuid("project_id").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  batchNo: varchar("batch_no", { length: 80 }),
  sourceType: varchar("source_type", { length: 30 }).notNull().default('experiment'),
  sourceLabel: varchar("source_label", { length: 160 }),
  producedAt: date("produced_at"),
  quantity: varchar("quantity", { length: 40 }),
  custodian: varchar("custodian", { length: 80 }),
  status: varchar("status", { length: 20 }).notNull().default('produced'),
  location: varchar("location", { length: 160 }),
  note: text("note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("ux_rd_samples_code").on(table.code),
  index("idx_rd_samples_project").on(table.projectId),
]);

export const rdMaterials = pgTable("rd_materials", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  projectId: uuid("project_id"),
  name: varchar("name", { length: 160 }).notNull(),
  spec: varchar("spec", { length: 160 }),
  manufacturer: varchar("manufacturer", { length: 160 }),
  supplier: varchar("supplier", { length: 160 }),
  batchNo: varchar("batch_no", { length: 80 }),
  purchaseInfo: text("purchase_info"),
  qualityFiles: text("quality_files"),
  techFiles: text("tech_files"),
  validUntil: date("valid_until"),
  relatedExperimentIds: text("related_experiment_ids").array().notNull().default([]),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_materials_project").on(table.projectId),
]);

export const rdSolutions = pgTable("rd_solutions", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  projectId: uuid("project_id").notNull(),
  domain: varchar("domain", { length: 30 }).notNull().default('coating'),
  name: varchar("name", { length: 200 }).notNull(),
  version: integer("version").notNull().default(1),
  status: varchar("status", { length: 20 }).notNull().default('draft'),
  content: text("content"),
  changeItems: text("change_items"),
  changeReason: text("change_reason"),
  experimentResult: text("experiment_result"),
  parentSolutionId: uuid("parent_solution_id"),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_solutions_project").on(table.projectId),
]);

export const rdExperimentRevisions = pgTable("rd_experiment_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  experimentId: uuid("experiment_id").notNull(),
  version: integer("version").notNull(),
  changeReason: text("change_reason"),
  /**
   * @type { [key: string]: unknown }
   */
  snapshot: jsonb("snapshot"),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_exp_revisions_exp").on(table.experimentId),
]);

export const rdExperiments = pgTable("rd_experiments", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  projectId: uuid("project_id").notNull(),
  stage: varchar("stage", { length: 30 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  templateId: uuid("template_id"),
  templateName: varchar("template_name", { length: 160 }),
  templateVersion: integer("template_version"),
  /**
   * @type { key: string, label: string, type: string, unit?: string, precision?: number, required?: boolean, refRange?: string, qualifiedRule?: string, help?: string, value?: string, origin?: string }[]
   */
  templateFields: jsonb("template_fields"),
  experimenterId: varchar("experimenter_id", { length: 64 }),
  experimenterName: varchar("experimenter_name", { length: 80 }),
  occurredAt: date("occurred_at").notNull(),
  location: varchar("location", { length: 160 }),
  purpose: text("purpose"),
  plannedSteps: text("planned_steps"),
  environment: varchar("environment", { length: 255 }),
  equipment: varchar("equipment", { length: 255 }),
  sampleCodes: text("sample_codes").array().notNull().default([]),
  batchNo: varchar("batch_no", { length: 80 }),
  solutionId: uuid("solution_id"),
  solutionVersion: varchar("solution_version", { length: 60 }),
  materialBatch: text("material_batch"),
  dataSource: varchar("data_source", { length: 30 }).notNull().default('manual'),
  observations: text("observations"),
  calculated: text("calculated"),
  conclusion: text("conclusion"),
  reachedTarget: varchar("reached_target", { length: 20 }).notNull().default('unknown'),
  failureReason: text("failure_reason"),
  anomaly: text("anomaly"),
  improvement: text("improvement"),
  fileNote: text("file_note"),
  status: varchar("status", { length: 20 }).notNull().default('draft'),
  parentExperimentId: uuid("parent_experiment_id"),
  version: integer("version").notNull().default(1),
  isHistory: boolean("is_history").notNull().default(false),
  submittedAt: customTimestamptz("submitted_at", { precision: 6 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("ux_rd_experiments_code").on(table.code),
  index("idx_rd_experiments_project").on(table.projectId),
]);

export const rdPlans = pgTable("rd_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  planYear: integer("plan_year").notNull(),
  department: varchar("department", { length: 80 }).notNull(),
  topic: varchar("topic", { length: 200 }).notNull(),
  objective: text("objective"),
  ownerId: varchar("owner_id", { length: 64 }),
  ownerName: varchar("owner_name", { length: 80 }),
  dueDate: date("due_date"),
  projectId: uuid("project_id"),
  status: varchar("status", { length: 20 }).notNull().default('planned'),
  note: text("note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_plans_year").on(table.planYear),
]);

export const rdIssues = pgTable("rd_issues", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  cause: text("cause"),
  action: text("action"),
  result: text("result"),
  status: varchar("status", { length: 20 }).notNull().default('open'),
  relatedType: varchar("related_type", { length: 30 }),
  relatedId: uuid("related_id"),
  relatedLabel: varchar("related_label", { length: 160 }),
  occurredAt: date("occurred_at"),
  resolvedAt: date("resolved_at"),
  isHistory: boolean("is_history").notNull().default(false),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_issues_project").on(table.projectId),
]);

export const rdProgressLogs = pgTable("rd_progress_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  stage: varchar("stage", { length: 30 }).notNull(),
  progress: integer("progress").notNull().default(0),
  occurredAt: date("occurred_at").notNull(),
  content: text("content").notNull(),
  achievements: text("achievements"),
  openIssues: text("open_issues"),
  nextUpdateAt: date("next_update_at"),
  isHistory: boolean("is_history").notNull().default(false),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_progress_project").on(table.projectId),
]);

export const rdRequirements = pgTable("rd_requirements", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  background: text("background"),
  customerNeed: text("customer_need"),
  targetProduct: varchar("target_product", { length: 160 }),
  proposerId: varchar("proposer_id", { length: 64 }),
  proposerName: varchar("proposer_name", { length: 80 }),
  source: varchar("source", { length: 80 }),
  projectId: uuid("project_id"),
  status: varchar("status", { length: 20 }).notNull().default('pending'),
  note: text("note"),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_requirements_status").on(table.status),
]);

export const rdProjectRevisions = pgTable("rd_project_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  version: integer("version").notNull().default(1),
  changeType: varchar("change_type", { length: 30 }).notNull(),
  summary: varchar("summary", { length: 200 }).notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  reason: text("reason"),
  operatorId: varchar("operator_id", { length: 64 }),
  operatorName: varchar("operator_name", { length: 80 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_project_revisions_project").on(table.projectId),
]);

export const rdProjectDocSlots = pgTable("rd_project_doc_slots", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull(),
  category: varchar("category", { length: 40 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default('pending'),
  note: text("note"),
  sortOrder: integer("sort_order").notNull().default(0),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_rd_doc_slots_project").on(table.projectId),
]);

export const rdProjects = pgTable("rd_projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  flowType: varchar("flow_type", { length: 20 }).notNull().default('new'),
  domain: varchar("domain", { length: 30 }).notNull().default('coating'),
  department: varchar("department", { length: 80 }).notNull(),
  product: varchar("product", { length: 160 }),
  ownerId: varchar("owner_id", { length: 64 }),
  ownerName: varchar("owner_name", { length: 80 }),
  memberIds: text("member_ids").array().notNull().default([]),
  memberNames: text("member_names").array().notNull().default([]),
  background: text("background"),
  objective: text("objective"),
  targetMetrics: text("target_metrics"),
  expectedOutput: text("expected_output"),
  technicalRoute: text("technical_route"),
  tags: text("tags").array().notNull().default([]),
  stage: varchar("stage", { length: 30 }).notNull().default('initiation'),
  status: varchar("status", { length: 30 }).notNull().default('active'),
  progress: integer("progress").notNull().default(0),
  planStart: date("plan_start"),
  planEnd: date("plan_end"),
  actualStart: varchar("actual_start", { length: 30 }),
  actualStartUnknown: boolean("actual_start_unknown").notNull().default(false),
  importDate: date("import_date"),
  launchDate: date("launch_date"),
  closedAt: date("closed_at"),
  nextUpdateAt: date("next_update_at"),
  planIds: text("plan_ids").array().notNull().default([]),
  baselineCompleted: text("baseline_completed"),
  baselineSolution: text("baseline_solution"),
  baselineResults: text("baseline_results"),
  baselineReports: text("baseline_reports"),
  baselineIssues: text("baseline_issues"),
  baselineNextPlan: text("baseline_next_plan"),
  baselineNote: text("baseline_note"),
  baselineEnteredBy: varchar("baseline_entered_by", { length: 80 }),
  baselineEnteredAt: customTimestamptz("baseline_entered_at", { precision: 6 }),
  completeness: integer("completeness").notNull().default(0),
  lastActivityAt: customTimestamptz("last_activity_at", { precision: 6 }),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("ux_rd_projects_code").on(table.code),
  index("idx_rd_projects_stage").on(table.stage),
  index("idx_rd_projects_flow").on(table.flowType),
]);

// table aliases
export const rdAccountEventsTable = rdAccountEvents;
export const rdAppSessionsTable = rdAppSessions;
export const rdAppUsersTable = rdAppUsers;
export const rdApplicationsTable = rdApplications;
export const rdArchivesTable = rdArchives;
export const rdAuditLogsTable = rdAuditLogs;
export const rdCoreAccessLogsTable = rdCoreAccessLogs;
export const rdCoreDocsTable = rdCoreDocs;
export const rdExperimentRevisionsTable = rdExperimentRevisions;
export const rdExperimentsTable = rdExperiments;
export const rdFilesTable = rdFiles;
export const rdInspectionsTable = rdInspections;
export const rdIssuesTable = rdIssues;
export const rdKnowledgeTable = rdKnowledge;
export const rdMaterialsTable = rdMaterials;
export const rdPilotsTable = rdPilots;
export const rdPlansTable = rdPlans;
export const rdProgressLogsTable = rdProgressLogs;
export const rdProjectDocSlotsTable = rdProjectDocSlots;
export const rdProjectRevisionsTable = rdProjectRevisions;
export const rdProjectsTable = rdProjects;
export const rdRequirementsTable = rdRequirements;
export const rdSampleEventsTable = rdSampleEvents;
export const rdSamplesTable = rdSamples;
export const rdSettingsTable = rdSettings;
export const rdSolutionsTable = rdSolutions;
export const rdStandardsTable = rdStandards;
export const rdTemplatesTable = rdTemplates;
export const rdTransfersTable = rdTransfers;
export const rdValidationsTable = rdValidations;
