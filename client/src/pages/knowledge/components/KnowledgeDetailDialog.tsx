import { ArrowUpRight, CopyPlus, Pencil, Quote, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  KNOWLEDGE_CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type KnowledgeRecord,
} from '@shared/api.interface';
import { StatusPill } from '@client/src/components/common/StatusPill';
import FieldList from '@client/src/components/common/FieldList';
import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

interface KnowledgeDetailDialogProps {
  record: KnowledgeRecord | null;
  onClose: () => void;
  onEdit: (record: KnowledgeRecord) => void;
  onDuplicate: (record: KnowledgeRecord) => void;
}

const KnowledgeDetailDialog = ({
  record,
  onClose,
  onEdit,
  onDuplicate,
}: KnowledgeDetailDialogProps) => (
  <Dialog open={Boolean(record)} onOpenChange={(open: boolean) => (open ? undefined : onClose())}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{record?.title ?? '知识详情'}</DialogTitle>
      </DialogHeader>

      {record ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="progress" dot={false}>
              {KNOWLEDGE_CATEGORY_LABELS[record.category]}
            </StatusPill>
            <span className="tnum text-[11px] text-muted-foreground">v{record.version}</span>
            <span className="text-[11px] text-muted-foreground">
              可见范围：{VISIBILITY_LABELS[record.visibility]}
            </span>
          </div>

          {record.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {record.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[11px] leading-4 text-muted-foreground"
                >
                  <Tag className="size-3" aria-hidden="true" />
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          <FieldList
            columns={2}
            items={[
              {
                label: '来源项目',
                value: record.sourceProjectId ? (
                  <Link
                    to={`/projects/${record.sourceProjectId}`}
                    className="inline-flex items-center gap-0.5 text-primary hover:underline"
                  >
                    {record.sourceLabel ?? '查看项目'}
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </Link>
                ) : (
                  record.sourceLabel ?? '—'
                ),
              },
              {
                label: '引用次数',
                value: (
                  <span className="inline-flex items-center gap-1">
                    <Quote className="size-3 text-muted-foreground" aria-hidden="true" />
                    {record.referenceCount}
                  </span>
                ),
                mono: true,
              },
              { label: '更新人', value: record.operatorName ?? '—' },
              { label: '更新时间', value: formatDateTime(record.updatedAt), mono: true },
            ]}
          />

          <div className="space-y-1.5">
            <div className="text-[11px] text-muted-foreground">摘要</div>
            <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground">
              {record.summary || '暂无摘要'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] text-muted-foreground">正文</div>
            <div className="max-h-[22rem] overflow-y-auto whitespace-pre-wrap break-words rounded-sm border border-border bg-muted/30 p-3 text-[13px] leading-relaxed text-foreground">
              {record.content || '暂无正文内容'}
            </div>
          </div>
        </div>
      ) : null}

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          关闭
        </Button>
        {record ? (
          <>
            <Button variant="ghost" className="gap-1.5" onClick={() => onDuplicate(record)}>
              <CopyPlus className="size-3.5" />
              另存为新版本
            </Button>
            <Button className="gap-1.5" onClick={() => onEdit(record)}>
              <Pencil className="size-3.5" />
              编辑
            </Button>
          </>
        ) : null}
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export default KnowledgeDetailDialog;
