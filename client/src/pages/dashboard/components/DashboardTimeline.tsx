import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { ProjectTimelineItem } from '@shared/api.interface';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { formatDateTime } from './format';

interface TimelinePanelProps {
  items: ProjectTimelineItem[];
}

const TimelinePanel = ({ items }: TimelinePanelProps) => {
  const sorted: ProjectTimelineItem[] = useMemo(
    () =>
      [...items].sort((a: ProjectTimelineItem, b: ProjectTimelineItem) => {
        const left = a.occurredAt ?? a.systemAt ?? '';
        const right = b.occurredAt ?? b.systemAt ?? '';
        return right.localeCompare(left);
      }),
    [items],
  );

  return (
    <SectionCard
      title="研发动态时间线"
      description="历史基线与上线后的每一次真实记录按时间倒序排列。"
    >
      {sorted.length === 0 ? (
        <EmptyState
          compact
          title="暂无研发动态"
          description="导入在研项目或记录进度后，时间线会按时间累积。"
        />
      ) : (
        <ol className="relative max-h-[420px] space-y-4 overflow-y-auto border-l border-border pl-4 pr-1">
          {sorted.map((item: ProjectTimelineItem) => {
            const isProjectLink: boolean = item.linkType === 'project' && Boolean(item.linkId);
            const time: string = formatDateTime(item.occurredAt ?? item.systemAt);
            const body = (
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-medium leading-5 text-foreground">
                    {item.title}
                  </span>
                  <span
                    className={
                      item.isHistory
                        ? 'rounded-full bg-highlight/10 px-2 py-0.5 text-[10px] leading-4 text-highlight'
                        : 'rounded-full bg-muted px-2 py-0.5 text-[10px] leading-4 text-muted-foreground'
                    }
                  >
                    {item.isHistory ? '历史基线' : '实时记录'}
                  </span>
                </div>
                {item.detail ? (
                  <p className="line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="tnum">{time}</span>
                  {item.actorName ? <span>{item.actorName}</span> : null}
                  {isProjectLink ? <span className="text-primary">查看项目</span> : null}
                </div>
              </div>
            );
            return (
              <li key={item.id} className="relative">
                <span
                  className={`absolute -left-[21px] top-1 size-2 rounded-full border ${
                    item.isHistory
                      ? 'border-highlight bg-highlight'
                      : 'border-primary bg-primary'
                  }`}
                />
                {isProjectLink ? (
                  <Link
                    to={`/projects/${item.linkId ?? ''}`}
                    className="block rounded-md transition-colors hover:bg-accent/50"
                  >
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ol>
      )}
    </SectionCard>
  );
};

export default TimelinePanel;
