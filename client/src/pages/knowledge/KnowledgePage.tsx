import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Sparkles, Tag } from 'lucide-react';
import {
  KNOWLEDGE_CATEGORIES,
  KNOWLEDGE_CATEGORY_LABELS,
  type KnowledgeRecord,
} from '@shared/api.interface';
import { fetchKnowledge } from '@client/src/api/assets';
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
import KnowledgeCard from './components/KnowledgeCard';
import KnowledgeFormDialog from './components/KnowledgeFormDialog';
import KnowledgeDetailDialog from './components/KnowledgeDetailDialog';

const PAGE_SIZE = 12;

const CardGridSkeleton = () => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="space-y-3 rounded-md border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3 w-8" />
        </div>
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </div>
    ))}
  </div>
);

const KnowledgePage = () => {
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('all');
  const [tag, setTag] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [detailRecord, setDetailRecord] = useState<KnowledgeRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<KnowledgeRecord | null>(null);
  const [seedRecord, setSeedRecord] = useState<KnowledgeRecord | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['knowledge', keyword, category, tag, page],
    queryFn: () =>
      fetchKnowledge({
        keyword: keyword.trim() || undefined,
        category: category === 'all' ? undefined : category,
        tag: tag ?? undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const records: KnowledgeRecord[] = useMemo(() => data?.items ?? [], [data]);
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const topTags = useMemo(() => {
    const counter = new Map<string, number>();
    records.forEach((record) => {
      record.tags.forEach((item) => counter.set(item, (counter.get(item) ?? 0) + 1));
    });
    return Array.from(counter.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([item]) => item);
  }, [records]);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['knowledge'] });
  };

  const openCreate = () => {
    setEditingRecord(null);
    setSeedRecord(null);
    setFormOpen(true);
  };

  const openEdit = (record: KnowledgeRecord) => {
    setDetailRecord(null);
    setEditingRecord(record);
    setSeedRecord(null);
    setFormOpen(true);
  };

  const openDuplicate = (record: KnowledgeRecord) => {
    setDetailRecord(null);
    setEditingRecord(null);
    setSeedRecord(record);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="知识资产"
        eyebrow="RES-06"
        description="技术文档、试验经验、失败经验、专利与应用案例统一沉淀，按授权检索、引用与复用；每条知识保留版本与可见范围。"
        actions={
          <Button className="gap-1.5" onClick={openCreate}>
            <Plus className="size-3.5" />
            沉淀知识
          </Button>
        }
      />

      <SectionCard
        bodyClassName="space-y-3"
        title="知识清单"
        description={`共 ${total} 条知识，支持按标题、摘要与标签检索。`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={keyword}
                placeholder="搜索标题 / 摘要 / 标签"
                className="h-8 w-56 pl-8 text-[12px]"
                aria-label="搜索知识资产"
                onChange={(event) => {
                  setKeyword(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select
              value={category}
              onValueChange={(value: string) => {
                setCategory(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-40 text-[12px]" aria-label="按类别筛选">
                <SelectValue placeholder="全部类别" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类别</SelectItem>
                {KNOWLEDGE_CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {KNOWLEDGE_CATEGORY_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {topTags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Tag className="size-3" aria-hidden="true" />
              标签
            </span>
            {topTags.map((item) => {
              const active = tag === item;
              return (
                <Button
                  key={item}
                  size="sm"
                  variant={active ? 'secondary' : 'outline'}
                  className={`h-6 min-h-0 rounded-sm px-2 text-[11px] ${
                    active ? 'border-primary/40 text-primary' : 'text-muted-foreground'
                  }`}
                  aria-pressed={active}
                  onClick={() => {
                    setTag(active ? null : item);
                    setPage(1);
                  }}
                >
                  {item}
                </Button>
              );
            })}
            {tag ? (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 min-h-0 px-2 text-[11px]"
                onClick={() => {
                  setTag(null);
                  setPage(1);
                }}
              >
                清除标签
              </Button>
            ) : null}
          </div>
        ) : null}

        {isLoading ? (
          <CardGridSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-6 py-10 text-center">
            <p className="text-[12px] text-muted-foreground">知识资产加载失败，请稍后重试。</p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              重试
            </Button>
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="还没有可复用的知识条目"
            description="把已验证的技术方案、踩过的坑与客户案例沉淀下来，后续项目可以直接引用。"
            action={
              <Button size="sm" className="gap-1.5" onClick={openCreate}>
                <Plus className="size-3.5" />
                沉淀第一条知识
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {records.map((record) => (
              <KnowledgeCard key={record.id} record={record} onOpen={setDetailRecord} />
            ))}
          </div>
        )}

        {total > 0 ? (
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="tnum text-[11px] text-muted-foreground">
              第 {page} / {totalPages} 页 · 共 {total} 条
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                上一页
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              >
                下一页
              </Button>
            </div>
          </div>
        ) : null}
      </SectionCard>

      <KnowledgeDetailDialog
        record={detailRecord}
        onClose={() => setDetailRecord(null)}
        onEdit={openEdit}
        onDuplicate={openDuplicate}
      />

      <KnowledgeFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        record={editingRecord}
        seed={seedRecord}
        onSaved={refresh}
      />
    </div>
  );
};

export default KnowledgePage;
