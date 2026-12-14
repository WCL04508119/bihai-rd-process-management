import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import type { CreateIssueRequest, IssueRecord } from '@shared/api.interface';
import { createIssue, updateIssue } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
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
import DateField from '@client/src/components/common/DateField';
import FormField, { FormAlert } from './FormField';
import { useProjectRefresh } from './hooks';

const RELATED_TYPE_LABELS: Record<string, string> = {
  experiment: '实验记录',
  validation: '性能验证',
  pilot: '中试',
  inspection: '第三方检测',
  application: '客户试用',
  other: '其他',
};

interface IssueForm {
  title: string;
  description: string;
  cause: string;
  action: string;
  relatedType: string;
  relatedLabel: string;
  occurredAt: string | null;
}

interface CreateIssueDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateIssueDialog = ({
  projectId,
  open,
  onOpenChange,
}: CreateIssueDialogProps) => {
  const refresh = useProjectRefresh(projectId);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<IssueForm>({
    title: '',
    description: '',
    cause: '',
    action: '',
    relatedType: '',
    relatedLabel: '',
    occurredAt: dayjs().format('YYYY-MM-DD'),
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      title: '',
      description: '',
      cause: '',
      action: '',
      relatedType: '',
      relatedLabel: '',
      occurredAt: dayjs().format('YYYY-MM-DD'),
    });
  }, [open]);

  const mutation = useMutation({
    mutationFn: (body: CreateIssueRequest) => createIssue(projectId, body),
    retry: false,
    onSuccess: async () => {
      toast.success('问题已登记');
      await refresh();
      onOpenChange(false);
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '问题登记失败')),
  });

  const submit = (): void => {
    const title = form.title.trim();
    if (!title) {
      setError('请填写问题标题');
      return;
    }
    setError(null);
    mutation.mutate({
      title,
      description: form.description.trim() || undefined,
      cause: form.cause.trim() || undefined,
      action: form.action.trim() || undefined,
      relatedType: form.relatedType || undefined,
      relatedLabel: form.relatedLabel.trim() || undefined,
      occurredAt: form.occurredAt ?? undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[15px]">新增问题</DialogTitle>
          <DialogDescription>
            登记研发过程中出现的问题、原因与改进措施，关闭时补充实际结果。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <FormField label="问题标题" required>
            <Input
              value={form.title}
              placeholder="一句话描述问题"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, title: event.target.value }))
              }
            />
          </FormField>

          <FormField label="问题描述">
            <Textarea
              rows={2}
              value={form.description}
              placeholder="问题现象、影响范围与发生场景"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, description: event.target.value }))
              }
            />
          </FormField>

          <FormField label="原因分析">
            <Textarea
              rows={2}
              value={form.cause}
              placeholder="定位到的根因"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, cause: event.target.value }))
              }
            />
          </FormField>

          <FormField label="改进措施">
            <Textarea
              rows={2}
              value={form.action}
              placeholder="已采取或计划采取的改进动作"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, action: event.target.value }))
              }
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="关联对象类型">
              <Select
                value={form.relatedType}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, relatedType: value }))
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="不关联" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(RELATED_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="关联对象标签">
              <Input
                value={form.relatedLabel}
                placeholder="如 EX-20260110-01"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, relatedLabel: event.target.value }))
                }
              />
            </FormField>
          </div>

          <FormField label="发生日期">
            <DateField
              value={form.occurredAt}
              onChange={(value) => setForm((prev) => ({ ...prev, occurredAt: value }))}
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
            登记问题
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface ResolveIssueDialogProps {
  projectId: string;
  issue: IssueRecord | null;
  onOpenChange: (open: boolean) => void;
}

export const ResolveIssueDialog = ({
  projectId,
  issue,
  onOpenChange,
}: ResolveIssueDialogProps) => {
  const refresh = useProjectRefresh(projectId);
  const [result, setResult] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!issue) return;
    setResult(issue.result ?? '');
    setError(null);
  }, [issue]);

  const mutation = useMutation({
    mutationFn: (body: { id: string; result: string }) =>
      updateIssue(body.id, { status: 'resolved', result: body.result }),
    retry: false,
    onSuccess: async () => {
      toast.success('问题已标记为已解决');
      await refresh();
      onOpenChange(false);
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '更新失败')),
  });

  const submit = (): void => {
    if (!issue) return;
    const trimmed = result.trim();
    if (!trimmed) {
      setError('请填写实际结果');
      return;
    }
    setError(null);
    mutation.mutate({ id: issue.id, result: trimmed });
  };

  return (
    <Dialog open={Boolean(issue)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[15px]">标记已解决</DialogTitle>
          <DialogDescription>{issue?.title ?? ''}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <FormField label="实际结果" required>
            <Textarea
              rows={4}
              value={result}
              placeholder="记录验证结果、改进效果与最终结论"
              onChange={(event) => setResult(event.target.value)}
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
            确认已解决
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
