import {
  DEPARTMENTS,
  isProjectDomain,
  isProjectFlowType,
  isProjectStage,
  isProjectStatus,
  type ProjectListQuery,
} from '@shared/api.interface';

export const COMPLETENESS_FILTERS = ['lt60', 'lt80', 'full'] as const;
export type CompletenessFilter = (typeof COMPLETENESS_FILTERS)[number];

export const isCompletenessFilter = (value: string): value is CompletenessFilter =>
  (COMPLETENESS_FILTERS as readonly string[]).includes(value);

export const COMPLETENESS_FILTER_LABELS: Record<CompletenessFilter, string> = {
  lt60: '低于 60%',
  lt80: '低于 80%',
  full: '已齐套',
};

export const PAGE_SIZE_OPTIONS = [20, 50, 100] as const;

export interface ProjectFilters {
  keyword: string;
  department: string;
  domain: string;
  flowType: string;
  stage: string;
  status: string;
  ownerId: string;
  year: string;
  completeness: string;
  importedFrom: string;
  importedTo: string;
  page: number;
  pageSize: number;
}

export const EMPTY_FILTERS: ProjectFilters = {
  keyword: '',
  department: '',
  domain: '',
  flowType: '',
  stage: '',
  status: '',
  ownerId: '',
  year: '',
  completeness: '',
  importedFrom: '',
  importedTo: '',
  page: 1,
  pageSize: 20,
};

export const buildInitialFilters = (params: URLSearchParams): ProjectFilters => {
  const department: string = params.get('department') ?? '';
  const flowType: string = params.get('flowType') ?? '';
  const stage: string = params.get('stage') ?? '';

  return {
    ...EMPTY_FILTERS,
    department: (DEPARTMENTS as readonly string[]).includes(department) ? department : '',
    flowType: isProjectFlowType(flowType) ? flowType : '',
    stage: isProjectStage(stage) ? stage : '',
  };
};

export const filtersToQuery = (filters: ProjectFilters): ProjectListQuery => {
  const query: ProjectListQuery = {
    page: filters.page,
    pageSize: filters.pageSize,
  };

  const keyword: string = filters.keyword.trim();
  if (keyword) query.keyword = keyword;
  if (filters.department) query.department = filters.department;
  if (isProjectDomain(filters.domain)) query.domain = filters.domain;
  if (isProjectFlowType(filters.flowType)) query.flowType = filters.flowType;
  if (isProjectStage(filters.stage)) query.stage = filters.stage;
  if (isProjectStatus(filters.status)) query.status = filters.status;
  if (filters.ownerId) query.ownerId = filters.ownerId;
  const year: number = Number(filters.year);
  if (filters.year && Number.isFinite(year)) query.year = year;
  if (isCompletenessFilter(filters.completeness)) query.completeness = filters.completeness;
  if (filters.importedFrom) query.importedFrom = filters.importedFrom;
  if (filters.importedTo) query.importedTo = filters.importedTo;

  return query;
};
