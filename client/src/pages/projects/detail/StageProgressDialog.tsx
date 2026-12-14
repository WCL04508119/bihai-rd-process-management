import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import {
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  type ProjectStage,
  type UpdateStageRequest,
} from '@shared/api.interface';
import { updateProjectStage } from '@client/src/api/projects';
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

interface StageForm {
  stage: ProjectStage;
  progress: string;
  occurredAt: string | null;
  content: string;
  achievements: string;
  openIssues: string;
  nextUpdateAt: string | null;
}

interface StageProgressDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialStage: ProjectStage;
  initialProgress: number;
}

const StageProgressDialog = ({
  projectId,
  open,
  onOpenChange,
  initialStage,
  initialProgress,
}: StageProgressDialogProps) => {
  const refresh = useProjectRefresh(projectId);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<StageForm>({
    stage: initialStage,
    progress: String(initialProgress),
    occurredAt: dayjs().format('YYYY-MM-DD'),
    content: '',
    achievements: '',
    openIssues: '',
    nextUpdateAt: null,
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      stage: initialStage,
      progress: String(initialProgress),
      occurredAt: dayjs().format('YYYY-MM-DD'),
      content: '',
      achievements: '',
      openIssues: '',
      nextUpdateAt: null,
    });
  }, [open, initialStage, initialProgress]);

  const mutation = useMutation({
    mutationFn: (body: UpdateStageRequest) => updateProjectStage(projectId, body),
    retry: false,
    onSuccess: async () => {
      toast.success('阶段进展已记录');
      await refresh();
      onOpenChange(false);
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '阶段进展保存失败')),
  });

  const progressValue = Number(form.progress);
  const previewValue = Number.isFinite(progressValue)
    ? Math.max(0, Math.min(100, progressValue))
    : 0;

  const submit = (): void => {
    const content = form.content.trim();
    if (!content) {
      setError('请填写本阶段实际进展');
      return;
    }
    if (!Number.isFinite(progressValue) || progressValue < 0 || progressValue > 100) {
      setError('进度需为 0–100 之间的数字');
      return;
    }
    setError(null);
    mutation.mutate({
      stage: form.stage,
      progress: progressValue,
      content,
      achievements: form.achievements.trim() || undefined,
      openIssues: form.openIssues.trim() || undefined,
      nextUpdateAt: form.nextUpdateAt,
      occurredAt: form.occurredAt ?? undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[15px]">更新阶段与进度</DialogTitle>
          <DialogDescription>
            提交后写入阶段进展记录，并同步更新阶段刻度与资料完整度。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="所属阶段" required>
              <Select
                value={form.stage}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, stage: value as ProjectStage }))
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_STAGES.map((stage) => (
                    <SelectItem key={stage} value={stage}>
                      {PROJECT_STAGE_LABELS[stage]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="整体进度（0–100）" required hint={`${previewValue}%`}>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.progress}
                className="tnum h-9"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, progress: event.target.value }))
                }
              />
            </FormField>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${previewValue}%` }}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="发生日期">
              <DateField
                value={form.occurredAt}
                onChange={(value) => setForm((prev) => ({ ...prev, occurredAt: value }))}
              />
            </FormField>
            <FormField label="预计下次更新">
              <DateField
                value={form.nextUpdateAt}
                onChange={(value) => setForm((prev) => ({ ...prev, nextUpdateAt: value }))}
              />
            </FormField>
          </div>

          <FormField label="本阶段实际进展" required>
            <Textarea
              rows={3}
              value={form.content}
              placeholder="记录本阶段真实完成的工作、结论与关键数据"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, content: event.target.value }))
              }
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="相关成果">
              <Textarea
                rows={2}
                value={form.achievements}
                placeholder="实验结论、性能数据、样品或报告"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, achievements: event.target.value }))
                }
              />
            </FormField>
            <FormField label="待解决问题">
              <Textarea
                rows={2}
                value={form.openIssues}
                placeholder="尚未解决的问题与影响"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, openIssues: event.target.value }))
                }
              />
            </FormField>
          </div>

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
            保存并刷新阶段
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StageProgressDialog;
