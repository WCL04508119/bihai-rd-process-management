import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Archive, Plus, RefreshCw, X } from 'lucide-react';
import {
  ARCHIVE_STATUSES,
  ARCHIVE_STATUS_LABELS,
  type ArchiveRecord,
} from '@shared/api.interface';
import { fetchArchiveSummary, fetchArchives } from '@client/src/api/assets';
import EmptyState from '@client/src/components/common/EmptyState';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import ArchiveClosureTable from './ArchiveClosureTable';
import ArchiveDetailDialog from './ArchiveDetailDialog';
import ArchiveFormDialog from './ArchiveFormDialog';
import SummaryPanel from './SummaryPanel';

const ALL = 'all';

interface ClosureTabProps {
  projectId: string | null;
  onProjectChange: (value: string | null) => void;
}

const SummarySkeleton = () => (
  <SectionCard title="结题报告汇总" description="正在加载项目资料清单">
    <div className="space-y-4">
      <Skeleton className="h-[76px] w-full" />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] w-full" />
        ))}
      </div>
      <Skeleton className="h-[120px] w-full" />
    </div>
  </SectionCard>
);

const ClosureTab = ({ projectId, onProjectChange }: ClosureTabProps) => {
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string>(ALL);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ArchiveRecord | null>(null);
  const [viewing, setViewing] = useState<ArchiveRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(keywordInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const summaryQuery = useQuery({
    queryKey: ['archives', 'summary', projectId ?? ''],
    queryFn: () => {
      if (!projectId) throw new Error('未选择项目');
      return fetchArchiveSummary(projectId);
    },
    enabled: Boolean(projectId),
  });

  const listQuery = useQuery({
    queryKey: ['archives', 'closure', projectId ?? '', keyword, status],
    queryFn: () =>
      fetchArchives({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        status: status === ALL ? undefined : status,
        pageSize: 50,
      }),
  });

  const rows = listQuery.data?.items ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (archive: ArchiveRecord) => {
    setEditing(archive);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2 rounded-md border border-border bg-card p-3">
        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">项目</Label>
          <div className="flex items-center gap-1">
            <ProjectSelect
              value={projectId}
              onChange={(value) => onProjectChange(value)}
              placeholder="全部项目"
              className="w-[240px]"
            />
            {projectId ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="清除项目筛选"
                className="size-8 shrink-0"
                onClick={() => onProjectChange(null)}
              >
                <X className="size-3.5" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="closure-keyword" className="text-[11px] text-muted-foreground">
            关键词
          </Label>
          <Input
            id="closure-keyword"
            value={keywordInput}
            placeholder="归档编号、标题或结论"
            className="w-[220px]"
            onChange={(event) => setKeywordInput(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">归档状态</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px]" aria-label="筛选归档状态">
              <SelectValue placeholder="状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部状态</SelectItem>
              {ARCHIVE_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {ARCHIVE_STATUS_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto flex items-center gap-2 pb-0.5">
          <Button type="button" variant="outline" size="sm" onClick={openCreate}>
            <Plus className="size-3.5" />
            发起结题归档
          </Button>
        </div>
      </div>

      {!projectId ? (
        <SectionCard title="结题报告汇总" description="选择项目后查看资料齐套情况">
          <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-4 text-[12px] leading-relaxed text-muted-foreground">
            结题归档前需要核对项目各阶段资料。在上方选择项目，即可查看立项信息、实验记录、材料、技术方案、
            性能验证、中试、第三方检测、现场应用等资料条目与缺失项。
          </p>
        </SectionCard>
      ) : summaryQuery.isLoading ? (
        <SummarySkeleton />
      ) : summaryQuery.isError ? (
        <SectionCard title="结题报告汇总" description="资料清单加载失败">
          <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
            <div className="text-[13px] text-foreground">无法获取该项目的结题资料</div>
            <Button variant="outline" size="sm" onClick={() => void summaryQuery.refetch()}>
              <RefreshCw className="size-3.5" />
              重新加载
            </Button>
          </div>
        </SectionCard>
      ) : summaryQuery.data ? (
        <SummaryPanel
          summary={summaryQuery.data}
          onStartArchive={openCreate}
          disabled={summaryQuery.data.project.status === 'closed'}
        />
      ) : null}

      <SectionCard
        title="结题归档记录"
        description={`共 ${rows.length} 条记录`}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void listQuery.refetch()}
            aria-label="刷新结题归档记录"
          >
            <RefreshCw className="size-3.5" />
            刷新
          </Button>
        }
        bodyClassName="p-0"
      >
        {!listQuery.isLoading && !listQuery.isError && rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Archive}
              title="暂无结题归档记录"
              description="项目完成验证与试用后，发起结题归档，把结题结论、成果版本与技术成熟情况一并留档。"
              action={
                <Button type="button" size="sm" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  发起结题归档
                </Button>
              }
            />
          </div>
        ) : (
          <ArchiveClosureTable
            rows={rows}
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            onRetry={() => void listQuery.refetch()}
            onView={setViewing}
            onEdit={openEdit}
          />
        )}
      </SectionCard>

      <ArchiveFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        archive={editing}
        presetProjectId={projectId}
      />

      <ArchiveDetailDialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        archive={viewing}
      />
    </div>
  );
};

export default ClosureTab;
