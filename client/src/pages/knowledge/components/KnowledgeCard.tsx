import { ArrowUpRight, Quote, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  KNOWLEDGE_CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type KnowledgeRecord,
} from '@shared/api.interface';
import { StatusPill } from '@client/src/components/common/StatusPill';
import { Button } from '@client/src/components/ui/button';

const formatDate = (value: string | null): string => (value ? value.slice(0, 10) : '—');

interface KnowledgeCardProps {
  record: KnowledgeRecord;
  onOpen: (record: KnowledgeRecord) => void;
}

const KnowledgeCard = ({ record, onOpen }: KnowledgeCardProps) => (
  <article className="flex h-full flex-col gap-3 rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/40">
    <header className="flex items-start justify-between gap-2">
      <StatusPill tone="progress" dot={false}>
        {KNOWLEDGE_CATEGORY_LABELS[record.category]}
      </StatusPill>
      <span className="tnum text-[11px] text-muted-foreground">v{record.version}</span>
    </header>

    <Button
      variant="ghost"
      className="h-auto min-h-0 justify-start whitespace-normal p-0 text-left text-[14px] font-medium leading-snug text-foreground hover:bg-transparent hover:text-primary"
      onClick={() => onOpen(record)}
    >
      {record.title}
    </Button>

    <p className="line-clamp-2 min-h-[2.5rem] text-[12px] leading-relaxed text-muted-foreground">
      {record.summary || '暂无摘要'}
    </p>

    {record.tags.length > 0 ? (
      <div className="flex flex-wrap items-center gap-1">
        {record.tags.slice(0, 4).map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[10px] leading-4 text-muted-foreground"
          >
            <Tag className="size-2.5" aria-hidden="true" />
            {tag}
          </span>
        ))}
        {record.tags.length > 4 ? (
          <span className="tnum text-[10px] text-muted-foreground">+{record.tags.length - 4}</span>
        ) : null}
      </div>
    ) : null}

    <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-3 text-[11px]">
      <div className="min-w-0">
        <dt className="text-muted-foreground">来源项目</dt>
        <dd className="mt-0.5 truncate text-[12px]">
          {record.sourceProjectId ? (
            <Link
              to={`/projects/${record.sourceProjectId}`}
              className="inline-flex max-w-full items-center gap-0.5 text-primary hover:underline"
            >
              <span className="truncate">{record.sourceLabel ?? '查看项目'}</span>
              <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
            </Link>
          ) : (
            <span className="text-foreground">{record.sourceLabel ?? '—'}</span>
          )}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-muted-foreground">可见范围</dt>
        <dd className="mt-0.5 text-[12px] text-foreground">
          {VISIBILITY_LABELS[record.visibility]}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-muted-foreground">引用次数</dt>
        <dd className="tnum mt-0.5 inline-flex items-center gap-1 text-[12px] text-foreground">
          <Quote className="size-3 text-muted-foreground" aria-hidden="true" />
          {record.referenceCount}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-muted-foreground">最近更新</dt>
        <dd className="tnum mt-0.5 text-[12px] text-foreground">{formatDate(record.updatedAt)}</dd>
      </div>
    </dl>
  </article>
);

export default KnowledgeCard;
