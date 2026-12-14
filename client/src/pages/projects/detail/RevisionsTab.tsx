import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { CreateRevisionRequest, ProjectDetail } from '@shared/api.interface';
import { createRevision } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
import FormField, { FormAlert } from './FormField';
import { useProjectRefresh } from './hooks';
import {
  REVISION_CHANGE_TYPES,
  REVISION_CHANGE_TYPE_LABELS,
  formatDateTime,
} from './utils';

interface RevisionForm {
  changeType: string;
  summary: string;
  oldValue: string;
  newValue: string;
  reason: string;
}

const RevisionDialog = ({
  projectId,
  open,
  onOpenChange,
}: {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const refresh = useProjectRefresh(projectId);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<RevisionForm>({
    changeType: 'target',
    summary: '',
    oldValue: '',
    newValue: '',
    reason: '',
  });

  const mutation = useMutation({
    mutationFn: (body: CreateRevisionRequest) => createRevision(projectId, body),
    retry: false,
    onSuccess: async () => {
      toast.success('修订已登记');
      await refresh();
      setForm({
        changeType: 'target',
        summary: '',
        oldValue: '',
        newValue: '',
        reason: '',
      });
      onOpenChange(false);
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '修订登记失败')),
  });

  const submit = (): void => {
    const summary = form.summary.trim();
    const reason = form.reason.trim();
    if (!summary || !reason) {
      setError('请填写变更摘要与变更原因');
      return;
    }
    setError(null);
    mutation.mutate({
      changeType: form.changeType,
      summary,
      oldValue: form.oldValue.trim() || undefined,
      newValue: form.newValue.trim() || undefined,
      reason,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setError(null);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[15px]">登记修订</DialogTitle>
          <DialogDescription>
            目标、成员、期限与技术路线的变更需留下旧值、新值与变更原因。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <FormField label="变更类型" required>
            <Select
              value={form.changeType}
              onValueChange={(value) =>
                setForm((prev) => ({ ...prev, changeType: value }))
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REVISION_CHANGE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {REVISION_CHANGE_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="变更摘要" required>
            <Textarea
              rows={2}
              value={form.summary}
              placeholder="一句话说明本次变更内容"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, summary: event.target.value }))
              }
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="变更前">
              <Textarea
                rows={2}
                value={form.oldValue}
                placeholder="原目标 / 原成员 / 原期限"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, oldValue: event.target.value }))
                }
              />
            </FormField>
            <FormField label="变更后">
              <Textarea
                rows={2}
                value={form.newValue}
                placeholder="调整后的内容"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, newValue: event.target.value }))
                }
              />
            </FormField>
          </div>

          <FormField label="变更原因" required>
            <Textarea
              rows={2}
              value={form.reason}
              placeholder="记录变更依据，便于追溯"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, reason: event.target.value }))
              }
            />
          </FormField>

          <FormAlert message={error} />
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" size="sm">
              取消
            </Button>
          </DialogClose>
          <Button size="sm" disabled={mutation.isPending} onClick={submit}>
            {mutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : null}
            登记修订
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RevisionsTab = ({ project }: { project: ProjectDetail }) => {
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="PRJ-05"
        title="修订历史"
        description="项目目标、成员、期限与技术路线的每次调整都保留旧值、新值与原因。"
        actions={
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Plus className="size-3.5" />
            登记修订
          </Button>
        }
        bodyClassName="p-0"
      >
        {project.revisions.length === 0 ? (
          <div className="px-4 py-3.5">
            <EmptyState
              compact
              title="暂无修订记录"
              description="项目立项后如需调整目标、成员或期限，请在此登记修订。"
            />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {project.revisions.map((revision) => {
              const expanded = expandedId === revision.id;
              return (
                <li
                  key={revision.id}
                  className="px-4 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="flex flex-wrap items-start gap-2">
                    <span className="doc-code">v{revision.version}</span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {REVISION_CHANGE_TYPE_LABELS[revision.changeType] ??
                            revision.changeType}
                        </span>
                        <span className="text-[13px] text-foreground">
                          {revision.summary}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="tnum">{formatDateTime(revision.createdAt)}</span>
                        <span>经办人 {revision.operatorName ?? '—'}</span>
                        {revision.reason ? <span>原因：{revision.reason}</span> : null}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-1.5 text-[11px]"
                      aria-expanded={expanded}
                      aria-label={`${expanded ? '收起' : '展开'}修订 v${revision.version} 的旧值与新值`}
                      onClick={() => setExpandedId(expanded ? null : revision.id)}
                    >
                      {expanded ? (
                        <ChevronDown className="size-3.5" />
                      ) : (
                        <ChevronRight className="size-3.5" />
                      )}
                      {expanded ? '收起' : '旧值 / 新值'}
                    </Button>
                  </div>

                  {expanded ? (
                    <div className="mt-2 grid gap-2 rounded-sm border border-border bg-muted/40 px-3 py-2 sm:grid-cols-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-muted-foreground">变更前</div>
                        <div className="break-words text-[12px] text-foreground">
                          {revision.oldValue ?? '—'}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-muted-foreground">变更后</div>
                        <div className="break-words text-[12px] text-foreground">
                          {revision.newValue ?? '—'}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <RevisionDialog
        projectId={project.id}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  );
};

export default RevisionsTab;
