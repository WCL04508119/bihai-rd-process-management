import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GitCompare, Plus, Download } from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import type { ExperimentListQuery } from '@shared/api.interface';
import {
  EXPERIMENT_DATA_SOURCE_LABELS,
  EXPERIMENT_STATUS_LABELS,
  PROJECT_STAGE_LABELS,
} from '@shared/api.interface';
import { downloadCsv } from '@client/src/utils/csv';
import { fetchExperiments } from '@client/src/api/lab';
import { Button } from '@client/src/components/ui/button';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import ExperimentFilters, {
  EMPTY_EXPERIMENT_FILTERS,
  type ExperimentFilterState,
} from './components/ExperimentFilters';
import ExperimentTable from './components/ExperimentTable';
import TrendPanel from './components/TrendPanel';
import DiffDialog from './components/DiffDialog';
import { collectMetricOptions } from './components/experimentUtils';

const ExperimentsPage = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<ExperimentFilterState>(EMPTY_EXPERIMENT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [diffOpen, setDiffOpen] = useState(false);
  const [trendProjectId, setTrendProjectId] = useState('');

  const listQuery = useMemo<ExperimentListQuery>(
    () => ({
      keyword: filters.keyword || undefined,
      projectId: filters.projectId || undefined,
      status: filters.status || undefined,
      stage: filters.stage || undefined,
      experimenterId: filters.experimenterId || undefined,
      from: filters.from ?? undefined,
      to: filters.to ?? undefined,
      page,
      pageSize,
    }),
    [filters, page, pageSize],
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['experiments', listQuery],
    queryFn: () => fetchExperiments(listQuery),
    retry: false,
  });

  const metricOptions = useMemo(() => {
    const items = data?.items ?? [];
    const scoped = trendProjectId
      ? items.filter((item) => item.projectId === trendProjectId)
      : items;
    return collectMetricOptions(scoped.map((item) => item.templateFields));
  }, [data, trendProjectId]);

  const handleFilterChange = useCallback((patch: Partial<ExperimentFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
    setSelectedIds([]);
    if (patch.projectId !== undefined) setTrendProjectId(patch.projectId);
  }, []);

  const handleReset = useCallback(() => {
    setFilters(EMPTY_EXPERIMENT_FILTERS);
    setPage(1);
    setSelectedIds([]);
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return prev;
      return [...prev, id];
    });
  }, []);

  const handleCopyIteration = useCallback(
    (id: string) => {
      navigate(`/experiments/new?from=${id}`);
    },
    [navigate],
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="实验记录中心"
        description="按项目、阶段、实验人与日期检索实验；勾选两条可对比差异，选择项目与指标可查看数值趋势。"
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                downloadCsv(
                  `实验清单-${dayjs().format('YYYYMMDD')}.csv`,
                  ['实验编号', '标题', '项目', '阶段', '实验人', '发生日期', '数据来源', '结论', '状态', '版本'],
                  items.map((item) => [
                    item.code,
                    item.title,
                    item.projectName ?? '',
                    PROJECT_STAGE_LABELS[item.stage],
                    item.experimenterName ?? '',
                    item.occurredAt,
                    EXPERIMENT_DATA_SOURCE_LABELS[item.dataSource],
                    item.conclusion ?? '',
                    EXPERIMENT_STATUS_LABELS[item.status],
                    item.version,
                  ]),
                );
                toast.success('实验清单已导出');
              }}
            >
              <Download className="size-3.5" />
              导出清单
            </Button>
            <Button asChild size="sm">
              <Link to="/experiments/new">
                <Plus className="size-4" />
                新建实验
              </Link>
            </Button>
          </div>
        }
      />

      <SectionCard
        title="检索条件"
        description="条件变更后立即查询，可组合项目、状态、阶段、实验人与发生日期区间。"
      >
        <ExperimentFilters value={filters} onChange={handleFilterChange} onReset={handleReset} />
      </SectionCard>

      <SectionCard
        title="实验清单"
        description="编号与版本按提交与修订累积，点击标题进入详情查看指标、附件与修订记录。"
        bodyClassName="p-0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="tnum text-[11px] text-muted-foreground">
              已选 {selectedIds.length}/2（最多勾选两条对比）
            </span>
            <Button
              size="sm"
              variant="outline"
              className="h-8"
              disabled={selectedIds.length !== 2}
              onClick={() => setDiffOpen(true)}
            >
              <GitCompare className="size-3.5" />
              对比差异
            </Button>
          </div>
        }
      >
        <ExperimentTable
          items={items}
          total={total}
          page={page}
          pageSize={pageSize}
          isLoading={isLoading}
          isError={isError}
          selectedIds={selectedIds}
          onRetry={() => void refetch()}
          onToggleSelect={handleToggleSelect}
          onCopyIteration={handleCopyIteration}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
        />
      </SectionCard>

      <SectionCard
        title="指标趋势对比"
        description="按项目与模板指标汇总已提交实验的数值，横向条形按发生日期排列。"
      >
        <TrendPanel
          projectId={trendProjectId}
          onProjectChange={setTrendProjectId}
          metricOptions={metricOptions}
        />
      </SectionCard>

      <DiffDialog
        open={diffOpen}
        onOpenChange={setDiffOpen}
        baseId={selectedIds[0] ?? null}
        targetId={selectedIds[1] ?? null}
      />
    </div>
  );
};

export default ExperimentsPage;
