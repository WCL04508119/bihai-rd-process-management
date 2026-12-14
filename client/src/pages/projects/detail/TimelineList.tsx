import { Link } from 'react-router-dom';
import { ArrowUpRight, History } from 'lucide-react';
import type { ProjectTimelineItem } from '@shared/api.interface';
import { StatusPill } from '@client/src/components/common/StatusPill';
import EmptyState from '@client/src/components/common/EmptyState';
import {
  formatDateTime,
  formatDay,
  timelineKindLabel,
  timelineLink,
} from './utils';

export const TimelineRow = ({
  item,
  projectId,
}: {
  item: ProjectTimelineItem;
  projectId: string;
}) => {
  const link = timelineLink(item.linkType, item.linkId, projectId);
  const showSystemAt =
    Boolean(item.systemAt) &&
    Boolean(item.occurredAt) &&
    (item.systemAt ?? '').slice(0, 10) !== (item.occurredAt ?? '').slice(0, 10);

  return (
    <li className="grid grid-cols-[74px_1fr] gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50">
      <div className="tnum pt-0.5 text-[11px] leading-5 text-muted-foreground">
        {formatDay(item.occurredAt)}
      </div>
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.isHistory ? (
            <>
              <StatusPill tone="highlight" dot={false}>
                <History className="size-3" />
                历史基线
              </StatusPill>
              <StatusPill tone="neutral" dot={false}>
                {timelineKindLabel(item.kind)}
              </StatusPill>
            </>
          ) : (
            <StatusPill tone="progress" dot={false}>
              {timelineKindLabel(item.kind)}
            </StatusPill>
          )}
          <span className="text-[13px] leading-5 text-foreground">{item.title}</span>
        </div>
        {item.detail ? (
          <p className="break-words text-[12px] leading-relaxed text-muted-foreground">
            {item.detail}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="tnum">发生 {formatDay(item.occurredAt)}</span>
          {showSystemAt ? (
            <span className="tnum">系统记录 {formatDateTime(item.systemAt)}</span>
          ) : null}
          {item.actorName ? <span>经办人 {item.actorName}</span> : null}
          {link ? (
            <Link
              to={link}
              className="inline-flex items-center gap-0.5 text-primary transition-colors hover:underline"
            >
              查看记录
              <ArrowUpRight className="size-3" />
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
};

interface TimelineListProps {
  items: ProjectTimelineItem[];
  projectId: string;
  emptyTitle: string;
  emptyDescription?: string;
}

const TimelineList = ({
  items,
  projectId,
  emptyTitle,
  emptyDescription,
}: TimelineListProps) => {
  if (items.length === 0) {
    return (
      <div className="px-4 py-3.5">
        <EmptyState compact title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <TimelineRow key={item.id} item={item} projectId={projectId} />
      ))}
    </ul>
  );
};

export default TimelineList;
