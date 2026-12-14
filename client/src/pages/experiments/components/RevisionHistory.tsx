import { useState } from 'react';
import { ChevronDown, ChevronRight, History } from 'lucide-react';
import type { ExperimentRevisionRecord } from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import EmptyState from '@client/src/components/common/EmptyState';
import { metricValueText } from './experimentUtils';

interface RevisionHistoryProps {
  revisions: ExperimentRevisionRecord[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

const formatMoment = (value: string): string => value.replace('T', ' ').slice(0, 16);

const RevisionHistory = ({ revisions, isLoading, isError, onRetry }: RevisionHistoryProps) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="space-y-2 rounded-md border border-border p-3">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-border px-4 py-6">
        <p className="text-[12px] text-muted-foreground">修订历史加载失败。</p>
        <Button size="sm" variant="outline" onClick={onRetry}>
          重新加载
        </Button>
      </div>
    );
  }

  if (revisions.length === 0) {
    return (
      <EmptyState
        compact
        icon={History}
        title="暂无修订记录"
        description="已提交的实验被修订后，旧版本快照会保存在这里。"
      />
    );
  }

  return (
    <ul className="space-y-2">
      {revisions.map((revision) => {
        const expanded = expandedId === revision.id;
        const snapshot = revision.snapshot;
        return (
          <li key={revision.id} className="rounded-md border border-border">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpandedId(expanded ? null : revision.id)}
              className="flex w-full items-start gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/50"
            >
              <span className="mt-0.5 text-muted-foreground">
                {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="tnum rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    v{revision.version}
                  </span>
                  <span className="text-[12px] text-foreground">
                    {revision.changeReason || '修订'}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 text-[11px] text-muted-foreground">
                  <span>{revision.operatorName || '—'}</span>
                  <span className="tnum">{formatMoment(revision.createdAt)}</span>
                </span>
              </span>
            </button>

            {expanded ? (
              <div className="space-y-2 border-t border-border bg-muted/20 px-3 py-2.5 text-[12px]">
                {snapshot ? (
                  <>
                    <div>
                      <div className="text-[11px] text-muted-foreground">发生日期</div>
                      <div className="tnum text-foreground">
                        {snapshot.occurredAt ? snapshot.occurredAt.slice(0, 10) : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">结论</div>
                      <div className="whitespace-pre-wrap break-words text-foreground">
                        {snapshot.conclusion || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">指标值</div>
                      {(snapshot.templateFields ?? []).length === 0 ? (
                        <div className="text-muted-foreground">—</div>
                      ) : (
                        <ul className="space-y-1">
                          {(snapshot.templateFields ?? []).map((field) => (
                            <li key={field.key} className="flex flex-wrap gap-x-2">
                              <span className="text-muted-foreground">{field.label}</span>
                              <span className="tnum text-foreground">{metricValueText(field)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-muted-foreground">该版本未保存快照。</div>
                )}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
};

export default RevisionHistory;
