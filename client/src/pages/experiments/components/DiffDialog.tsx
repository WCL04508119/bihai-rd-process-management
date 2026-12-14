import { useQuery } from '@tanstack/react-query';
import { ArrowRight, GitCompare } from 'lucide-react';
import type { ExperimentDiffItem } from '@shared/api.interface';
import { fetchExperimentDiff } from '@client/src/api/lab';
import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Skeleton } from '@client/src/components/ui/skeleton';
import EmptyState from '@client/src/components/common/EmptyState';

interface DiffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  baseId: string | null;
  targetId: string | null;
}

const DiffRows = ({ items }: { items: ExperimentDiffItem[] }) => {
  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-4 text-center text-[12px] text-muted-foreground">
        这组字段完全一致，没有差异。
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-border">
      <div className="grid grid-cols-[110px_1fr_1fr] gap-2 border-b border-border bg-muted/60 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>字段</span>
        <span>原记录</span>
        <span>对比记录</span>
      </div>
      <ul className="divide-y divide-border">
        {items.map((item) => {
          const changed = item.before !== item.after;
          return (
            <li
              key={item.key}
              className="grid grid-cols-[110px_1fr_1fr] items-start gap-2 px-3 py-2 text-[12px]"
            >
              <span className="text-muted-foreground">{item.label}</span>
              <span className="whitespace-normal break-words text-muted-foreground">
                {item.before || '—'}
              </span>
              <span
                className={`whitespace-normal break-words ${
                  changed
                    ? '-mx-1 rounded-sm border-l-2 border-highlight bg-highlight/5 px-1 text-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {item.after || '—'}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const DiffDialog = ({ open, onOpenChange, baseId, targetId }: DiffDialogProps) => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['experiment-diff', baseId ?? '', targetId ?? ''],
    queryFn: () => fetchExperimentDiff(baseId ?? '', targetId ?? ''),
    enabled: open && !!baseId && !!targetId,
    retry: false,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px]">
            <GitCompare className="size-4 text-primary" />
            实验差异对比
          </DialogTitle>
          <DialogDescription>
            逐项对比基础字段与指标值，变化部分以铜色标出，便于判断迭代方向。
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-6 w-2/3" />
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-border px-4 py-8">
            <p className="text-[12px] text-muted-foreground">差异数据加载失败，请重试。</p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              重新加载
            </Button>
          </div>
        ) : !data ? (
          <EmptyState compact icon={GitCompare} title="暂无可对比数据" description="请选择两条实验记录。" />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-[12px]">
              <span className="doc-code">{data.base.code}</span>
              <span className="max-w-[220px] truncate text-foreground">{data.base.title}</span>
              <ArrowRight className="size-3.5 text-muted-foreground" />
              <span className="doc-code">{data.target.code}</span>
              <span className="max-w-[220px] truncate text-foreground">{data.target.title}</span>
            </div>

            <div className="space-y-2">
              <h3 className="text-[13px] font-medium text-foreground">基础字段</h3>
              <DiffRows items={data.changedFields} />
            </div>

            <div className="space-y-2">
              <h3 className="text-[13px] font-medium text-foreground">指标数据</h3>
              <DiffRows items={data.metricDiffs} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default DiffDialog;
