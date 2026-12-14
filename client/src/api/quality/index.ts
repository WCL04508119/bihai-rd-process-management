import type {
  ApplicationRecord,
  BatchFileUpdateRequest,
  CreateApplicationRequest,
  CreateFileRequest,
  CreateInspectionRequest,
  CreatePilotRequest,
  CreateStandardRequest,
  CreateValidationRequest,
  FileListQuery,
  FileRecord,
  InspectionRecord,
  PageResult,
  PilotRecord,
  QualityListQuery,
  StandardRecord,
  UpdateFileRequest,
  ValidationRecord,
} from '@shared/api.interface';
import { apiDelete, apiGet, apiPatch, apiPost, buildQuery } from '@client/src/api/client';

export const fetchValidations = (query: QualityListQuery) =>
  apiGet<PageResult<ValidationRecord>>('/api/quality/validations', buildQuery({ ...query }));

export const createValidation = (body: CreateValidationRequest) =>
  apiPost<ValidationRecord>('/api/quality/validations', body);

export const updateValidation = (id: string, body: Partial<CreateValidationRequest>) =>
  apiPatch<ValidationRecord>(`/api/quality/validations/${id}`, body);

export const fetchStandards = (query: QualityListQuery) =>
  apiGet<PageResult<StandardRecord>>('/api/quality/standards', buildQuery({ ...query }));

export const createStandard = (body: CreateStandardRequest) =>
  apiPost<StandardRecord>('/api/quality/standards', body);

export const updateStandard = (id: string, body: Partial<CreateStandardRequest>) =>
  apiPatch<StandardRecord>(`/api/quality/standards/${id}`, body);

export const fetchPilots = (query: QualityListQuery) =>
  apiGet<PageResult<PilotRecord>>('/api/quality/pilots', buildQuery({ ...query }));

export const createPilot = (body: CreatePilotRequest) =>
  apiPost<PilotRecord>('/api/quality/pilots', body);

export const updatePilot = (id: string, body: Partial<CreatePilotRequest>) =>
  apiPatch<PilotRecord>(`/api/quality/pilots/${id}`, body);

export const fetchInspections = (query: QualityListQuery) =>
  apiGet<PageResult<InspectionRecord>>('/api/quality/inspections', buildQuery({ ...query }));

export const createInspection = (body: CreateInspectionRequest) =>
  apiPost<InspectionRecord>('/api/quality/inspections', body);

export const updateInspection = (id: string, body: Partial<CreateInspectionRequest>) =>
  apiPatch<InspectionRecord>(`/api/quality/inspections/${id}`, body);

export const fetchApplications = (query: QualityListQuery) =>
  apiGet<PageResult<ApplicationRecord>>('/api/quality/applications', buildQuery({ ...query }));

export const createApplication = (body: CreateApplicationRequest) =>
  apiPost<ApplicationRecord>('/api/quality/applications', body);

export const updateApplication = (id: string, body: Partial<CreateApplicationRequest>) =>
  apiPatch<ApplicationRecord>(`/api/quality/applications/${id}`, body);

export const fetchFiles = (query: FileListQuery) =>
  apiGet<PageResult<FileRecord>>('/api/quality/files', buildQuery({ ...query }));

export const createFile = (body: CreateFileRequest) =>
  apiPost<FileRecord>('/api/quality/files', body);

export const updateFile = (id: string, body: UpdateFileRequest) =>
  apiPatch<FileRecord>(`/api/quality/files/${id}`, body);

export const deleteFile = (id: string) => apiDelete<{ success: boolean }>(`/api/quality/files/${id}`);

export const batchUpdateFiles = (body: BatchFileUpdateRequest) =>
  apiPost<FileRecord[]>('/api/quality/files/batch', body);
