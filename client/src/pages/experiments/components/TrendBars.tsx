import { TrendingUp } from 'lucide-react';
import type { TrendPoint } from '@shared/api.interface';
import { Skeleton } from '@client/src/components/ui/skeleton';
import EmptyState from '@client/src/components/common/EmptyState';
import { formatDate } from './experimentUtils';

interface TrendBarsProps {
  points: TrendPoint[];
  unit: string | null;
  isLoading?: boolean;
  emptyHint?: string;
  limit?: number;
}

const TrendBars = ({
  points,
  unit,
  isLoading = false,
  emptyHint = '该项目暂无已提交的数值指标记录。完成实验并提交后即可查看趋势。',
  limit,
}: TrendBarsProps) => {
  const visible = limit ? points.slice(-limit) : points;

  if (isLoading) {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="h-6 w-[86px]" />
            <Skeleton className="h-2.5 flex-1" />
            <Skeleton className="h-4 w-[80px]" />
          </div>
        ))}
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <EmptyState
        compact
        icon={TrendingUp}
        title="暂无可比数值"
        description={emptyHint}
      />
    );
  }

  const max = Math.max(...visible.map((point) => Math.abs(point.value)), 1);

  return (
    <ul className="space-y-2.5">
      {visible.map((point) => {
        const ratio = Math.min(Math.abs(point.value) / max, 1);
        const width = Math.max(ratio * 100, 4);
        return (
          <li key={`${point.experimentId}-${point.occurredAt}`} className="group relative">
            <div className="flex items-center gap-3">
              <div className="w-[86px] shrink-0">
                <div className="tnum text-[11px] leading-4 text-muted-foreground">
                  {formatDate(point.occurredAt)}
                </div>
                <div className="tnum truncate text-[10px] leading-4 text-muted-foreground/80">
                  {point.code}
                </div>
              </div>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-2.5 rounded-full bg-primary transition-all duration-200"
                  style={{ width: `${width}%` }}
                />
              </div>
              <div className="tnum w-[96px] shrink-0 text-right text-[12px] text-foreground">
                {point.value}
                {unit ? (
                  <span className="ml-1 text-[10px] text-muted-foreground">{unit}</span>
                ) : null}
              </div>
            </div>
            <div className="pointer-events-none absolute right-0 top-full z-20 hidden w-[228px] rounded-md border border-border bg-popover p-2 text-[11px] leading-5 text-popover-foreground shadow-md group-hover:block">
              <div className="tnum text-muted-foreground">实验编号</div>
              <div className="tnum text-foreground">{point.code}</div>
              <div className="mt-1 text-muted-foreground">样品编号</div>
              <div className="break-words text-foreground">{point.sampleCode ?? '—'}</div>
              <div className="mt-1 text-muted-foreground">方案版本</div>
              <div className="text-foreground">{point.solutionVersion ?? '—'}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default TrendBars;
