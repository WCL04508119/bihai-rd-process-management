import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FolderArchive, RefreshCw, X } from 'lucide-react';
import {
  ARCHIVE_STATUSES,
  ARCHIVE_STATUS_LABELS,
  type ArchiveRecord,
} from '@shared/api.interface';
import { fetchArchives } from '@client/src/api/assets';
import EmptyState from '@client/src/components/common/EmptyState';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import ArchiveDetailDialog from './ArchiveDetailDialog';
import ResultArchiveTable from './ResultArchiveTable';

const ALL = 'all';

interface ResultTabProps {
  projectId: string | null;
  onProjectChange: (value: string | null) => void;
}

const ResultTab = ({ projectId, onProjectChange }: ResultTabProps) => {
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string>('archived');
  const [viewing, setViewing] = useState<ArchiveRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(keywordInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const listQuery = useQuery({
    queryKey: ['archives', 'results', projectId ?? '', keyword, status],
    queryFn: () =>
      fetchArchives({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        status: status === ALL ? undefined : status,
        pageSize: 50,
      }),
  });

  const rows = listQuery.data?.items ?? [];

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
          <Label htmlFor="result-keyword" className="text-[11px] text-muted-foreground">
            关键词
          </Label>
          <Input
            id="result-keyword"
            value={keywordInput}
            placeholder="归档编号、标题或结论"
            className="w-[220px]"
            onChange={(event) => setKeywordInput(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">归档状态</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px]" aria-label="筛选成果档案状态">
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

        <div className="ml-auto pb-0.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void listQuery.refetch()}
            aria-label="刷新成果档案"
          >
            <RefreshCw className="size-3.5" />
            刷新
          </Button>
        </div>
      </div>

      <SectionCard
        title="成果档案"
        description={`共 ${rows.length} 份档案，含成果版本、成熟度、知识产权与商业化信息`}
        bodyClassName="p-0"
      >
        {!listQuery.isLoading && !listQuery.isError && rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={FolderArchive}
              title="暂无成果档案"
              description="已归档的结题记录会在这里形成成果档案。先去「结题归档」页签发起归档，并把归档状态设为「已归档」。"
            />
          </div>
        ) : (
          <ResultArchiveTable
            rows={rows}
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            onRetry={() => void listQuery.refetch()}
            onView={setViewing}
          />
        )}
      </SectionCard>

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

export default ResultTab;
