import type {
  AccessLogRecord,
  AccountEventRecord,
  AppSettings,
  ArchiveRecord,
  ArchiveSummary,
  AuditLogQuery,
  AuditLogRecord,
  CoreDocRecord,
  CreateAccountEventRequest,
  CreateArchiveRequest,
  CreateCoreDocRequest,
  CreateKnowledgeRequest,
  CreateTransferRequest,
  KnowledgeRecord,
  PageResult,
  TransferRecord,
  UpdateArchiveRequest,
  UpdateKnowledgeRequest,
  UpdateSettingsRequest,
} from '@shared/api.interface';
import { apiGet, apiPatch, apiPost, apiPut, buildQuery } from '@client/src/api/client';

export const fetchArchives = (
  query: { keyword?: string; status?: string; projectId?: string; page?: number; pageSize?: number } = {},
) => apiGet<PageResult<ArchiveRecord>>('/api/assets/archives', buildQuery({ ...query }));

export const fetchArchiveSummary = (projectId: string) =>
  apiGet<ArchiveSummary>(`/api/assets/archives/summary/${projectId}`);

export const createArchive = (body: CreateArchiveRequest) =>
  apiPost<ArchiveRecord>('/api/assets/archives', body);

export const updateArchive = (id: string, body: UpdateArchiveRequest) =>
  apiPatch<ArchiveRecord>(`/api/assets/archives/${id}`, body);

export const fetchCoreDocs = (query: { keyword?: string; category?: string } = {}) =>
  apiGet<PageResult<CoreDocRecord>>('/api/assets/core-docs', buildQuery({ ...query }));

export const fetchCoreDoc = (id: string) =>
  apiGet<CoreDocRecord>(`/api/assets/core-docs/${id}`);

export const downloadCoreDoc = (id: string) =>
  apiPost<{ id: string; title: string; url: string | null; content: string | null }>(
    `/api/assets/core-docs/${id}/download`,
  );

export const createCoreDoc = (body: CreateCoreDocRequest) =>
  apiPost<CoreDocRecord>('/api/assets/core-docs', body);

export const updateCoreDoc = (id: string, body: Partial<CreateCoreDocRequest>) =>
  apiPatch<CoreDocRecord>(`/api/assets/core-docs/${id}`, body);

export const fetchAccessLogs = (
  query: { docId?: string; page?: number; pageSize?: number } = {},
) => apiGet<PageResult<AccessLogRecord>>('/api/assets/core-docs/access-logs', buildQuery({ ...query }));

export const fetchTransfers = (
  query: { projectId?: string; keyword?: string; page?: number; pageSize?: number } = {},
) => apiGet<PageResult<TransferRecord>>('/api/assets/transfers', buildQuery({ ...query }));

export const createTransfer = (body: CreateTransferRequest) =>
  apiPost<TransferRecord>('/api/assets/transfers', body);

export const updateTransfer = (id: string, body: Partial<CreateTransferRequest>) =>
  apiPatch<TransferRecord>(`/api/assets/transfers/${id}`, body);

export const fetchKnowledge = (
  query: { keyword?: string; category?: string; tag?: string; page?: number; pageSize?: number } = {},
) => apiGet<PageResult<KnowledgeRecord>>('/api/assets/knowledge', buildQuery({ ...query }));

export const createKnowledge = (body: CreateKnowledgeRequest) =>
  apiPost<KnowledgeRecord>('/api/assets/knowledge', body);

export const updateKnowledge = (id: string, body: UpdateKnowledgeRequest) =>
  apiPatch<KnowledgeRecord>(`/api/assets/knowledge/${id}`, body);

export const fetchAuditLogs = (query: AuditLogQuery = {}) =>
  apiGet<PageResult<AuditLogRecord>>('/api/assets/audit-logs', buildQuery({ ...query }));

export const fetchAccountEvents = (query: { page?: number; pageSize?: number } = {}) =>
  apiGet<PageResult<AccountEventRecord>>('/api/assets/account-events', buildQuery({ ...query }));

export const createAccountEvent = (body: CreateAccountEventRequest) =>
  apiPost<AccountEventRecord>('/api/assets/account-events', body);

export const fetchSettings = () => apiGet<AppSettings>('/api/assets/settings');

export const updateSettings = (body: UpdateSettingsRequest) =>
  apiPut<AppSettings>('/api/assets/settings', body);
