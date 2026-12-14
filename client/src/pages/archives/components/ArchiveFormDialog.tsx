import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ARCHIVE_STATUSES,
  ARCHIVE_STATUS_LABELS,
  type ArchiveRecord,
  type ArchiveStatus,
  type CreateArchiveRequest,
} from '@shared/api.interface';
import { createArchive, updateArchive } from '@client/src/api/assets';
import { getApiErrorMessage } from '@client/src/api/client';
import DateField from '@client/src/components/common/DateField';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { Textarea } from '@client/src/components/ui/textarea';
import { MATURITY_OPTIONS } from './archiveUtils';

interface ArchiveFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  archive: ArchiveRecord | null;
  presetProjectId?: string | null;
}

interface ArchiveFormState {
  projectId: string | null;
  title: string;
  closedAt: string | null;
  conclusion: string;
  maturity: string;
  resultVersion: string;
  unresolved: string;
  reportNote: string;
  status: ArchiveStatus;
}

interface ArchiveFormErrors {
  projectId?: string;
  title?: string;
  conclusion?: string;
}

const buildInitial = (
  archive: ArchiveRecord | null,
  presetProjectId: string | null,
): ArchiveFormState => ({
  projectId: archive?.projectId ?? presetProjectId ?? null,
  title: archive?.title ?? '',
  closedAt: archive?.closedAt ?? null,
  conclusion: archive?.conclusion ?? '',
  maturity: archive?.maturity ?? MATURITY_OPTIONS[0],
  resultVersion: archive?.resultVersion ?? '',
  unresolved: archive?.unresolved ?? '',
  reportNote: archive?.reportNote ?? '',
  status: archive?.status ?? 'archived',
});

const ArchiveFormDialog = ({
  open,
  onOpenChange,
  archive,
  presetProjectId = null,
}: ArchiveFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ArchiveFormState>(() =>
    buildInitial(archive, presetProjectId),
  );
  const [errors, setErrors] = useState<ArchiveFormErrors>({});

  useEffect(() => {
    if (!open) return;
    setForm(buildInitial(archive, presetProjectId));
    setErrors({});
  }, [open, archive, presetProjectId]);

  const mutation = useMutation({
    mutationFn: (body: CreateArchiveRequest) =>
      archive ? updateArchive(archive.id, body) : createArchive(body),
    retry: false,
    onSuccess: async () => {
      toast.success(
        archive ? '结题归档信息已更新' : '结题归档已提交，项目状态已更新为已结题',
      );
      await queryClient.invalidateQueries({ queryKey: ['archives'] });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['plans'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: (error: unknown) =>
      toast.error(getApiErrorMessage(error, '结题归档保存失败')),
  });

  const patchForm = (patch: Partial<ArchiveFormState>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = () => {
    const nextErrors: ArchiveFormErrors = {};
    if (!form.projectId) nextErrors.projectId = '请选择结题项目';
    if (!form.title.trim()) nextErrors.title = '请填写结题报告标题';
    if (!form.conclusion.trim()) nextErrors.conclusion = '请填写结题结论';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !form.projectId) return;

    const body: CreateArchiveRequest = {
      projectId: form.projectId,
      title: form.title.trim(),
      closedAt: form.closedAt,
      conclusion: form.conclusion.trim(),
      maturity: form.maturity || undefined,
      resultVersion: form.resultVersion.trim() || undefined,
      unresolved: form.unresolved.trim() || undefined,
      reportNote: form.reportNote.trim() || undefined,
      status: form.status,
    };
    mutation.mutate(body);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[16px]">
            {archive ? '编辑结题归档' : '发起结题归档'}
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            {archive
              ? '修正结题结论与成果版本后，归档记录同步更新。'
              : '提交后项目进入结题归档阶段，并出现在成果档案中（选择「已归档」时）。'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-[12px] text-foreground">
              结题项目 <span className="text-status-overdue">*</span>
            </Label>
            <ProjectSelect
              value={form.projectId}
              onChange={(value) => patchForm({ projectId: value })}
              className="w-full"
            />
            {errors.projectId ? (
              <p className="text-[11px] text-status-overdue">{errors.projectId}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="archive-title" className="text-[12px] text-foreground">
              结题报告标题 <span className="text-status-overdue">*</span>
            </Label>
            <Input
              id="archive-title"
              value={form.title}
              maxLength={200}
              placeholder="如：耐高温环氧防腐涂层体系结题报告"
              onChange={(event) => patchForm({ title: event.target.value })}
            />
            {errors.title ? (
              <p className="text-[11px] text-status-overdue">{errors.title}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] text-foreground">结题日期</Label>
            <DateField
              value={form.closedAt}
              onChange={(value) => patchForm({ closedAt: value })}
              placeholder="选择结题日期"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="archive-maturity" className="text-[12px] text-foreground">
              技术成熟情况
            </Label>
            <Select
              value={form.maturity}
              onValueChange={(value) => patchForm({ maturity: value })}
            >
              <SelectTrigger id="archive-maturity" className="w-full">
                <SelectValue placeholder="选择成熟情况" />
              </SelectTrigger>
              <SelectContent>
                {MATURITY_OPTIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="archive-version" className="text-[12px] text-foreground">
              成果版本
            </Label>
            <Input
              id="archive-version"
              value={form.resultVersion}
              maxLength={60}
              placeholder="如：V3.2"
              onChange={(event) => patchForm({ resultVersion: event.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="archive-status" className="text-[12px] text-foreground">
              归档状态
            </Label>
            <Select
              value={form.status}
              onValueChange={(value) => patchForm({ status: value as ArchiveStatus })}
            >
              <SelectTrigger id="archive-status" className="w-full">
                <SelectValue placeholder="选择归档状态" />
              </SelectTrigger>
              <SelectContent>
                {ARCHIVE_STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {ARCHIVE_STATUS_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              选择「已归档」将直接进入成果档案，选择「结题准备中」可先补充资料。
            </p>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="archive-conclusion" className="text-[12px] text-foreground">
              结题结论 <span className="text-status-overdue">*</span>
            </Label>
            <Textarea
              id="archive-conclusion"
              value={form.conclusion}
              rows={3}
              placeholder="总结技术指标达成情况、成果形态与可推广范围"
              onChange={(event) => patchForm({ conclusion: event.target.value })}
            />
            {errors.conclusion ? (
              <p className="text-[11px] text-status-overdue">{errors.conclusion}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="archive-unresolved" className="text-[12px] text-foreground">
              未解决事项
            </Label>
            <Textarea
              id="archive-unresolved"
              value={form.unresolved}
              rows={2}
              placeholder="列出未解决的技术问题与后续计划"
              onChange={(event) => patchForm({ unresolved: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="archive-report-note" className="text-[12px] text-foreground">
              报告说明
            </Label>
            <Textarea
              id="archive-report-note"
              value={form.reportNote}
              rows={2}
              placeholder="说明报告原件存放位置、检测报告编号等"
              onChange={(event) => patchForm({ reportNote: event.target.value })}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            type="button"
            data-ai-section-type="button"
            disabled={mutation.isPending}
            onClick={handleSubmit}
          >
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {mutation.isPending ? '提交中…' : archive ? '保存' : '发起归档'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ArchiveFormDialog;
