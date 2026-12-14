import type {
  CreateExperimentRequest,
  CreateMaterialRequest,
  CreateSampleEventRequest,
  CreateSampleRequest,
  CreateSolutionRequest,
  CreateTemplateRequest,
  ExperimentDiff,
  ExperimentListQuery,
  ExperimentRecord,
  ExperimentRevisionRecord,
  MaterialRecord,
  PageResult,
  SampleDetail,
  SampleEventRecord,
  SampleRecord,
  SolutionRecord,
  TemplateRecord,
  TrendResult,
  UpdateExperimentRequest,
} from '@shared/api.interface';
import { apiGet, apiPatch, apiPost, buildQuery } from '@client/src/api/client';

export const fetchExperiments = (query: ExperimentListQuery) =>
  apiGet<PageResult<ExperimentRecord>>('/api/lab/experiments', buildQuery({ ...query }));

export const fetchExperiment = (id: string) =>
  apiGet<ExperimentRecord>(`/api/lab/experiments/${id}`);

export const createExperiment = (body: CreateExperimentRequest) =>
  apiPost<ExperimentRecord>('/api/lab/experiments', body);

export const updateExperiment = (id: string, body: UpdateExperimentRequest) =>
  apiPatch<ExperimentRecord>(`/api/lab/experiments/${id}`, body);

export const submitExperiment = (id: string) =>
  apiPost<ExperimentRecord>(`/api/lab/experiments/${id}/submit`);

export const fetchExperimentRevisions = (id: string) =>
  apiGet<ExperimentRevisionRecord[]>(`/api/lab/experiments/${id}/revisions`);

export const fetchExperimentDiff = (id: string, againstId: string) =>
  apiGet<ExperimentDiff>(`/api/lab/experiments/${id}/diff`, { againstId });

export const fetchTrend = (projectId: string, metricKey: string) =>
  apiGet<TrendResult>('/api/lab/experiments/trend', { projectId, metricKey });

export const fetchTemplates = (query: { category?: string; domain?: string } = {}) =>
  apiGet<TemplateRecord[]>('/api/lab/templates', buildQuery({ ...query }));

export const createTemplate = (body: CreateTemplateRequest) =>
  apiPost<TemplateRecord>('/api/lab/templates', body);

export const updateTemplate = (id: string, body: Partial<CreateTemplateRequest>) =>
  apiPatch<TemplateRecord>(`/api/lab/templates/${id}`, body);

export const fetchSolutions = (query: { projectId?: string; keyword?: string } = {}) =>
  apiGet<PageResult<SolutionRecord>>('/api/lab/solutions', buildQuery({ ...query }));

export const createSolution = (body: CreateSolutionRequest) =>
  apiPost<SolutionRecord>('/api/lab/solutions', body);

export const updateSolution = (id: string, body: Partial<CreateSolutionRequest>) =>
  apiPatch<SolutionRecord>(`/api/lab/solutions/${id}`, body);

export const fetchMaterials = (
  query: { projectId?: string; keyword?: string; page?: number; pageSize?: number } = {},
) => apiGet<PageResult<MaterialRecord>>('/api/lab/materials', buildQuery({ ...query }));

export const createMaterial = (body: CreateMaterialRequest) =>
  apiPost<MaterialRecord>('/api/lab/materials', body);

export const fetchSamples = (
  query: {
    projectId?: string;
    keyword?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  } = {},
) => apiGet<PageResult<SampleRecord>>('/api/lab/samples', buildQuery({ ...query }));

export const fetchSampleDetail = (id: string) =>
  apiGet<SampleDetail>(`/api/lab/samples/${id}`);

export const createSample = (body: CreateSampleRequest) =>
  apiPost<SampleRecord>('/api/lab/samples', body);

export const createSampleEvent = (id: string, body: CreateSampleEventRequest) =>
  apiPost<SampleEventRecord>(`/api/lab/samples/${id}/events`, body);
