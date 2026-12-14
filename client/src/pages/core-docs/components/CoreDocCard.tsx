import { useState } from 'react';
import { Eye, Lock, Pencil, ShieldAlert } from 'lucide-react';
import {
  CORE_CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type CoreDocRecord,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { StatusPill, type Tone } from '@client/src/components/common/StatusPill';

const visibilityTone = (record: CoreDocRecord): Tone => {
  if (record.visibility === 'core_team') return 'danger';
  if (record.visibility === 'management') return 'highlight';
  if (record.visibility === 'department') return 'warning';
  return 'neutral';
};

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

interface CoreDocCardProps {
  doc: CoreDocRecord;
  onOpen: (id: string) => void;
  onEdit: (doc: CoreDocRecord) => void;
}

const CoreDocCard = ({ doc, onOpen, onEdit }: CoreDocCardProps) => {
  const [deniedHint, setDeniedHint] = useState(false);

  return (
    <article className="flex h-full flex-col gap-3 rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/40">
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="doc-code shrink-0 text-[11px]">{doc.code}</span>
          <StatusPill tone="neutral" dot={false}>
            {CORE_CATEGORY_LABELS[doc.category]}
          </StatusPill>
        </div>
        {doc.canAccess ? (
          <StatusPill tone="success">可查看</StatusPill>
        ) : (
          <StatusPill tone="danger">
            <Lock className="size-3" aria-hidden="true" />
            无权查看
          </StatusPill>
        )}
      </header>

      <Button
        variant="ghost"
        className="h-auto min-h-0 justify-start whitespace-normal p-0 text-left text-[14px] font-medium leading-snug text-foreground hover:bg-transparent hover:text-primary"
        onClick={() => {
          if (doc.canAccess) {
            setDeniedHint(false);
            onOpen(doc.id);
            return;
          }
          setDeniedHint(true);
        }}
      >
        {doc.title}
      </Button>

      <p
        className={`line-clamp-2 min-h-[2.5rem] text-[12px] leading-relaxed ${
          doc.canAccess ? 'text-muted-foreground' : 'text-muted-foreground/40'
        }`}
      >
        {doc.canAccess ? doc.summary || '暂无摘要' : '摘要仅对授权范围人员可见。'}
      </p>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
        <div className="min-w-0">
          <dt className="text-muted-foreground">密级</dt>
          <dd className="mt-0.5">
            <StatusPill tone={visibilityTone(doc)} dot={false}>
              {VISIBILITY_LABELS[doc.visibility]}
            </StatusPill>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">版本</dt>
          <dd className="tnum mt-0.5 text-[12px] text-foreground">v{doc.version}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">关联项目</dt>
          <dd className="mt-0.5 truncate text-[12px] text-foreground">
            {doc.projectName ?? '—'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">维护人</dt>
          <dd className="mt-0.5 truncate text-[12px] text-foreground">
            {doc.ownerName ?? '—'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">最近更新</dt>
          <dd className="tnum mt-0.5 text-[12px] text-foreground">
            {formatDateTime(doc.updatedAt)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">查看 / 下载</dt>
          <dd className="tnum mt-0.5 text-[12px] text-foreground">
            {doc.viewCount} / {doc.downloadCount}
          </dd>
        </div>
      </dl>

      {deniedHint && !doc.canAccess ? (
        <p className="flex items-start gap-1.5 rounded-sm border border-status-overdue/30 bg-status-overdue/5 px-2 py-1.5 text-[11px] leading-relaxed text-status-overdue">
          <ShieldAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          该资料超出您的查看范围，如需授权请联系系统管理员。
        </p>
      ) : null}

      <footer className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
        {doc.canAccess ? (
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onOpen(doc.id)}>
            <Eye className="size-3.5" />
            查看详情
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-muted-foreground"
            onClick={() => setDeniedHint(true)}
          >
            <Lock className="size-3.5" />
            无权查看
          </Button>
        )}
        {doc.canAccess ? (
          <Button size="sm" variant="ghost" className="gap-1.5" onClick={() => onEdit(doc)}>
            <Pencil className="size-3.5" />
            编辑
          </Button>
        ) : null}
      </footer>
    </article>
  );
};

export default CoreDocCard;
