import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PackageSearch, Plus, Search, X } from 'lucide-react';
import {
  SAMPLE_STATUS_LABELS,
  SAMPLE_STATUSES,
  type SampleRecord,
  type SampleStatus,
} from '@shared/api.interface';
import { fetchSamples } from '@client/src/api/lab';
import PageHeader from '@client/src/components/common/PageHeader';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import EmptyState from '@client/src/components/common/EmptyState';
import { StatusPill, type Tone } from '@client/src/components/common/StatusPill';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import {
  ALL_VALUE,
  ErrorState,
  FilterSelect,
  PAGE_SIZE,
  Pager,
  TableSkeleton,
  formatDate,
  useDebounced,
} from '@client/src/pages/testing/components/shared';
import SampleFormDialog from './components/SampleFormDialog';
import SampleTraceDialog from './components/SampleTraceDialog';

const COLUMN_COUNT = 10;

const SOURCE_LABELS: Record<string, string> = {
  experiment: '实验',
  pilot: '中试',
  other: '其他',
};

const sampleTone = (status: SampleStatus): Tone => {
  if (status === 'stored') return 'success';
  if (status === 'sent' || status === 'received') return 'progress';
  return 'neutral';
};

const STATUS_OPTIONS = SAMPLE_STATUSES.map((value: SampleStatus) => ({
  value,
  label: SAMPLE_STATUS_LABELS[value],
}));

const SamplesPage = () => {
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const keyword = useDebounced(keywordInput);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>(ALL_VALUE);
  const [formOpen, setFormOpen] = useState(false);
  const [traceId, setTraceId] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [keyword, projectId, status]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['samples', projectId ?? '', keyword, status, page],
    queryFn: () =>
      fetchSamples({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        status: status === ALL_VALUE ? undefined : status,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const records: SampleRecord[] = data?.items ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="样品与批次追溯 · VAL-03 / AC-05"
        title="样品追踪"
        description="样品编号在实验、中试、检测与现场应用之间保持一致，可按编号追溯全链路并登记送样、接收、保存与处置流转。"
        actions={
          <Button type="button" size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="size-3.5" />
            新增样品
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            placeholder="编号 / 名称 / 批次"
            aria-label="按编号、名称或批次搜索样品"
            className="h-8 w-[220px] pl-8 text-[13px]"
          />
        </div>
        <ProjectSelect
          value={projectId}
          onChange={(value: string) => setProjectId(value)}
          placeholder="全部项目"
          className="h-8 w-[240px] text-[13px]"
        />
        {projectId ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="清除项目筛选"
            className="h-8 px-2 text-[12px] text-muted-foreground"
            onClick={() => setProjectId(null)}
          >
            <X className="size-3.5" />
            清除
          </Button>
        ) : null}
        <FilterSelect
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          placeholder="全部状态"
          ariaLabel="按样品状态筛选"
        />
      </div>

      <div className="rounded-md border border-border bg-card">
        {isError ? (
          <div className="p-4">
            <ErrorState onRetry={() => void refetch()} />
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60">
                  <TableHead className="px-3 text-[12px]">样品编号</TableHead>
                  <TableHead className="px-3 text-[12px]">名称</TableHead>
                  <TableHead className="px-3 text-[12px]">项目</TableHead>
                  <TableHead className="px-3 text-[12px]">批次</TableHead>
                  <TableHead className="px-3 text-[12px]">来源</TableHead>
                  <TableHead className="px-3 text-[12px]">产生日期</TableHead>
                  <TableHead className="px-3 text-[12px]">保管人</TableHead>
                  <TableHead className="px-3 text-[12px]">当前状态</TableHead>
                  <TableHead className="px-3 text-[12px]">流转记录</TableHead>
                  <TableHead className="px-3 text-right text-[12px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? <TableSkeleton cols={COLUMN_COUNT} /> : null}
                {!isLoading
                  ? records.map((record: SampleRecord) => (
                      <TableRow key={record.id}>
                        <TableCell className="px-3 py-2.5">
                          <span className="doc-code">{record.code}</span>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate px-3 py-2.5 text-[13px]">
                          {record.name}
                        </TableCell>
                        <TableCell className="max-w-[170px] truncate px-3 py-2.5 text-[13px]">
                          {record.projectName ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.batchNo ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-[12px]">
                          {SOURCE_LABELS[record.sourceType] ?? record.sourceType}
                          {record.sourceLabel ? (
                            <span className="ml-1 text-muted-foreground">
                              · {record.sourceLabel}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.producedAt)}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-[13px]">
                          {record.custodian ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5">
                          <StatusPill tone={sampleTone(record.status)}>
                            {SAMPLE_STATUS_LABELS[record.status]}
                          </StatusPill>
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.eventCount} 条
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-[12px]"
                            onClick={() => setTraceId(record.id)}
                          >
                            追溯
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  : null}
              </TableBody>
            </Table>
            {!isLoading && records.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={PackageSearch}
                  title="暂无样品档案"
                  description="样品编号在实验、中试、检测与现场应用之间保持一致，建档后可追溯全链路并登记流转事件（VAL-03 / AC-05）。"
                  action={
                    <Button type="button" size="sm" onClick={() => setFormOpen(true)}>
                      <Plus className="size-3.5" />
                      新增样品
                    </Button>
                  }
                />
              </div>
            ) : null}
            {!isLoading && records.length > 0 ? (
              <Pager
                page={data?.page ?? page}
                pageSize={data?.pageSize ?? PAGE_SIZE}
                total={data?.total ?? 0}
                onChange={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <SampleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultProjectId={projectId}
      />
      <SampleTraceDialog sampleId={traceId} onClose={() => setTraceId(null)} />
    </div>
  );
};

export default SamplesPage;
