import type {
  CreateIssueRequest,
  CreatePlanRequest,
  CreateProgressRequest,
  CreateProjectRequest,
  CreateRequirementRequest,
  CreateRevisionRequest,
  DashboardOverview,
  DashboardQuery,
  DocSlotRecord,
  ImportProjectRequest,
  IssueRecord,
  PageResult,
  PlanRecord,
  ProjectDetail,
  ProjectListQuery,
  ProjectRecord,
  ProgressLogRecord,
  ProjectRevisionRecord,
  RequirementRecord,
  UpdateDocSlotRequest,
  UpdateIssueRequest,
  UpdatePlanRequest,
  UpdateProjectRequest,
  UpdateStageRequest,
} from '@shared/api.interface';
import { apiGet, apiPatch, apiPost, buildQuery } from '@client/src/api/client';

export const fetchProjects = (query: ProjectListQuery) =>
  apiGet<PageResult<ProjectRecord>>('/api/projects', buildQuery({ ...query }));

export const fetchDashboard = (query: DashboardQuery = {}) =>
  apiGet<DashboardOverview>('/api/projects/overview', buildQuery({ ...query }));

export const fetchProjectDetail = (id: string) =>
  apiGet<ProjectDetail>(`/api/projects/${id}`);

export const createProject = (body: CreateProjectRequest) =>
  apiPost<ProjectDetail>('/api/projects', body);

export const importProject = (body: ImportProjectRequest) =>
  apiPost<ProjectDetail>('/api/projects/import', body);

export const updateProject = (id: string, body: UpdateProjectRequest) =>
  apiPatch<ProjectDetail>(`/api/projects/${id}`, body);

export const updateProjectStage = (id: string, body: UpdateStageRequest) =>
  apiPost<ProjectDetail>(`/api/projects/${id}/stage`, body);

export const updateDocSlot = (slotId: string, body: UpdateDocSlotRequest) =>
  apiPatch<DocSlotRecord>(`/api/projects/doc-slots/${slotId}`, body);

export const createRevision = (projectId: string, body: CreateRevisionRequest) =>
  apiPost<ProjectRevisionRecord>(`/api/projects/${projectId}/revisions`, body);

export const createProgress = (projectId: string, body: CreateProgressRequest) =>
  apiPost<ProgressLogRecord>(`/api/projects/${projectId}/progress`, body);

export const createIssue = (projectId: string, body: CreateIssueRequest) =>
  apiPost<IssueRecord>(`/api/projects/${projectId}/issues`, body);

export const updateIssue = (issueId: string, body: UpdateIssueRequest) =>
  apiPatch<IssueRecord>(`/api/projects/issues/${issueId}`, body);

export const fetchRequirements = (query: { keyword?: string; page?: number; pageSize?: number } = {}) =>
  apiGet<PageResult<RequirementRecord>>('/api/projects/requirements', buildQuery({ ...query }));

export const createRequirement = (body: CreateRequirementRequest) =>
  apiPost<RequirementRecord>('/api/projects/requirements', body);

export const fetchPlans = (query: { year?: number; department?: string; keyword?: string } = {}) =>
  apiGet<PageResult<PlanRecord>>('/api/projects/plans', buildQuery({ ...query }));

export const createPlan = (body: CreatePlanRequest) =>
  apiPost<PlanRecord>('/api/projects/plans', body);

export const updatePlan = (id: string, body: UpdatePlanRequest) =>
  apiPatch<PlanRecord>(`/api/projects/plans/${id}`, body);
