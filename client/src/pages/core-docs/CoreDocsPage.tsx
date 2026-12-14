import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Plus, Search } from 'lucide-react';
import {
  CORE_CATEGORIES,
  CORE_CATEGORY_LABELS,
  type CoreDocRecord,
} from '@shared/api.interface';
import { fetchCoreDocs } from '@client/src/api/assets';
import PageHeader from '@client/src/components/common/PageHeader';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import CoreDocCard from './components/CoreDocCard';
import CoreDocFormDialog from './components/CoreDocFormDialog';
import CoreDocDetailDialog from './components/CoreDocDetailDialog';
import AccessAuditPanel from './components/AccessAuditPanel';

const CardGridSkeleton = () => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="space-y-3 rounded-md border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-14" />
        </div>
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-8 w-full" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    ))}
  </div>
);

const CoreDocsPage = () => {
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<CoreDocRecord | null>(null);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['core-docs', keyword, category],
    queryFn: () =>
      fetchCoreDocs({
        keyword: keyword.trim() || undefined,
        category: category === 'all' ? undefined : category,
      }),
  });

  const docs: CoreDocRecord[] = useMemo(() => data?.items ?? [], [data]);
  const lockedCount = useMemo(() => docs.filter((doc) => !doc.canAccess).length, [docs]);

  const handleOpen = useCallback((id: string) => setActiveDocId(id), []);

  const handleNew = () => {
    setEditingDoc(null);
    setFormOpen(true);
  };

  const handleEdit = (doc: CoreDocRecord) => {
    setEditingDoc(doc);
    setFormOpen(true);
  };

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['core-docs'] });
    void queryClient.invalidateQueries({ queryKey: ['core-access-logs'] });
  }, [queryClient]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="核心资料库"
        eyebrow="RES-04 / GOV-02"
        description="核心配方与核心工艺作为独立保密资料管理：按预设范围查看与下载，每次访问（查看/下载）都会写入访问审计，可追溯到人。"
        actions={
          <Button className="gap-1.5" onClick={handleNew}>
            <Plus className="size-3.5" />
            新建保密资料
          </Button>
        }
      />

      <SectionCard
        bodyClassName="space-y-3"
        title="资料清单"
        description={`授权范围内共 ${docs.length} 条，其中 ${lockedCount} 条无权查看。`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={keyword}
                placeholder="搜索标题、编号或摘要"
                className="h-8 w-56 pl-8 text-[12px]"
                aria-label="搜索保密资料"
                onChange={(event) => setKeyword(event.target.value)}
              />
            </div>
            <Select
              value={category}
              onValueChange={(value: string) => setCategory(value)}
            >
              <SelectTrigger className="h-8 w-40 text-[12px]" aria-label="按类别筛选">
                <SelectValue placeholder="全部类别" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类别</SelectItem>
                {CORE_CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {CORE_CATEGORY_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {isLoading ? (
          <CardGridSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-6 py-10 text-center">
            <p className="text-[12px] text-muted-foreground">保密资料加载失败，请稍后重试。</p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              重试
            </Button>
          </div>
        ) : docs.length === 0 ? (
          <EmptyState
            icon={Lock}
            title="当前范围内还没有保密资料"
            description="核心配方与核心工艺应单独建立保密条目，设置查看范围后再授权给团队成员。"
            action={
              <Button size="sm" className="gap-1.5" onClick={handleNew}>
                <Plus className="size-3.5" />
                新建保密资料
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {docs.map((doc) => (
              <CoreDocCard
                key={doc.id}
                doc={doc}
                onOpen={handleOpen}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <AccessAuditPanel docs={docs} />

      <CoreDocFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        doc={editingDoc}
        onSaved={refresh}
      />

      <CoreDocDetailDialog
        docId={activeDocId}
        onClose={() => setActiveDocId(null)}
        onEdit={handleEdit}
        onAccessed={refresh}
      />
    </div>
  );
};

export default CoreDocsPage;
