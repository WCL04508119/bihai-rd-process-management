import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import type { ProjectRecord } from '@shared/api.interface';
import { fetchProjects } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import PageHeader from '@client/src/components/common/PageHeader';
import { Button } from '@client/src/components/ui/button';
import ProjectFilterBar from './components/ProjectFilterBar';
import ProjectTable from './components/ProjectTable';
import RequirementDialog from './components/RequirementDialog';
import {
  EMPTY_FILTERS,
  buildInitialFilters,
  filtersToQuery,
  type ProjectFilters,
} from './components/filters';
import { exportProjectsCsv } from './components/format';

const ProjectsPage = () => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState<ProjectFilters>(() =>
    buildInitialFilters(searchParams),
  );
  const [keywordDraft, setKeywordDraft] = useState<string>('');

  const patchFilters = useCallback((patch: Partial<ProjectFilters>) => {
    setFilters((prev: ProjectFilters) => ({ ...prev, ...patch, page: 1 }));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      patchFilters({ keyword: keywordDraft });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [keywordDraft, patchFilters]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['projects', 'list', filters],
    queryFn: () => fetchProjects(filtersToQuery(filters)),
    staleTime: 15_000,
  });

  const items: ProjectRecord[] = data?.items ?? [];
  const total: number = data?.total ?? 0;

  const handleReset = () => {
    setKeywordDraft('');
    setFilters(EMPTY_FILTERS);
  };

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev: ProjectFilters) => ({ ...prev, page }));
  }, []);

  const handlePageSizeChange = useCallback((pageSize: number) => {
    setFilters((prev: ProjectFilters) => ({ ...prev, pageSize, page: 1 }));
  }, []);

  const handleRetry = () => {
    void refetch();
  };

  const handleExport = () => {
    if (items.length === 0) return;
    exportProjectsCsv(items);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PRJ-10 · 项目档案检索"
        title="项目中心"
        description="按项目编号、名称、产品、标签、部门、领域、负责人、阶段、状态、年度、资料完整度与导入日期检索研发项目档案。"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport} disabled={items.length === 0}>
              <Download />
              导出清单
            </Button>
            <RequirementDialog />
            <Button asChild variant="outline" size="sm">
              <Link to="/projects/import">在研项目导入</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/projects/new">新立项</Link>
            </Button>
          </>
        }
      />

      <ProjectFilterBar
        filters={filters}
        keyword={keywordDraft}
        onKeywordChange={setKeywordDraft}
        onPatch={patchFilters}
        onReset={handleReset}
      />

      <ProjectTable
        items={items}
        total={total}
        page={filters.page}
        pageSize={filters.pageSize}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getApiErrorMessage(error, '无法获取项目清单')}
        onRetry={handleRetry}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
    </div>
  );
};

export default ProjectsPage;
