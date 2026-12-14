import type { PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { rdAuditLogs } from '@server/database/schema';

export interface AuditEntry {
  objectType: string;
  objectId?: string | null;
  objectLabel?: string | null;
  action: 'create' | 'update' | 'submit' | 'archive' | 'delete' | 'view' | 'download';
  fieldSummary?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
  operatorId?: string | null;
  operatorName?: string | null;
}

export const writeAuditLog = async (
  db: PostgresJsDatabase,
  entry: AuditEntry,
): Promise<void> => {
  await db.insert(rdAuditLogs).values({
    objectType: entry.objectType,
    objectId: entry.objectId ?? null,
    objectLabel: entry.objectLabel ?? null,
    action: entry.action,
    fieldSummary: entry.fieldSummary ?? null,
    oldValue: entry.oldValue ?? null,
    newValue: entry.newValue ?? null,
    reason: entry.reason ?? null,
    operatorId: entry.operatorId ?? null,
    operatorName: entry.operatorName ?? null,
  });
};

export const toIsoString = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
};

export const toDateString = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value.slice(0, 10);
};

export const formatOperator = (name: string | undefined, id: string | undefined): string | null => {
  return name ?? id ?? null;
};
