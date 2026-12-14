import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { CreateTransferRequest, TransferRecord } from '@shared/api.interface';
import { createTransfer, updateTransfer } from '@client/src/api/assets';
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
import { Textarea } from '@client/src/components/ui/textarea';

interface TransferFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transfer: TransferRecord | null;
  presetProjectId?: string | null;
  onSaved?: (transfer: TransferRecord) => void;
}

interface TransferFormState {
  projectId: string | null;
  title: string;
  solutionVersion: string;
  scope: string;
  process: string;
  materialRequirement: string;
  inspectionRequirement: string;
  actualStatus: string;
  transferredAt: string | null;
  fileNote: string;
}

interface TransferFormErrors {
  projectId?: string;
  title?: string;
}

const buildInitial = (
  transfer: TransferRecord | null,
  presetProjectId: string | null,
): TransferFormState => ({
  projectId: transfer?.projectId ?? presetProjectId ?? null,
  title: transfer?.title ?? '',
  solutionVersion: transfer?.solutionVersion ?? '',
  scope: transfer?.scope ?? '',
  process: transfer?.process ?? '',
  materialRequirement: transfer?.materialRequirement ?? '',
  inspectionRequirement: transfer?.inspectionRequirement ?? '',
  actualStatus: transfer?.actualStatus ?? '',
  transferredAt: transfer?.transferredAt ?? null,
  fileNote: transfer?.fileNote ?? '',
});

const TransferFormDialog = ({
  open,
  onOpenChange,
  transfer,
  presetProjectId = null,
  onSaved,
}: TransferFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TransferFormState>(() =>
    buildInitial(transfer, presetProjectId),
  );
  const [errors, setErrors] = useState<TransferFormErrors>({});

  useEffect(() => {
    if (!open) return;
    setForm(buildInitial(transfer, presetProjectId));
    setErrors({});
  }, [open, transfer, presetProjectId]);

  const mutation = useMutation({
    mutationFn: (body: CreateTransferRequest) =>
      transfer ? updateTransfer(transfer.id, body) : createTransfer(body),
    retry: false,
    onSuccess: async (saved: TransferRecord) => {
      toast.success(transfer ? '生产移交记录已更新' : '生产移交已登记');
      await queryClient.invalidateQueries({ queryKey: ['archives'] });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (error: unknown) =>
      toast.error(getApiErrorMessage(error, '生产移交保存失败')),
  });

  const patchForm = (patch: Partial<TransferFormState>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = () => {
    const nextErrors: TransferFormErrors = {};
    if (!form.projectId) nextErrors.projectId = '请选择移交项目';
    if (!form.title.trim()) nextErrors.title = '请填写移交标题';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !form.projectId) return;

    const body: CreateTransferRequest = {
      projectId: form.projectId,
      title: form.title.trim(),
      solutionVersion: form.solutionVersion.trim() || undefined,
      scope: form.scope.trim() || undefined,
      process: form.process.trim() || undefined,
      materialRequirement: form.materialRequirement.trim() || undefined,
      inspectionRequirement: form.inspectionRequirement.trim() || undefined,
      actualStatus: form.actualStatus.trim() || undefined,
      transferredAt: form.transferredAt,
      fileNote: form.fileNote.trim() || undefined,
    };
    mutation.mutate(body);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[16px]">
            {transfer ? '编辑生产移交' : '新增生产移交'}
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            记录最终技术方案、生产工艺与检验要求向生产部门的移交情况。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-[12px] text-foreground">
              移交项目 <span className="text-status-overdue">*</span>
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
            <Label htmlFor="transfer-title" className="text-[12px] text-foreground">
              移交标题 <span className="text-status-overdue">*</span>
            </Label>
            <Input
              id="transfer-title"
              value={form.title}
              maxLength={200}
              placeholder="如：耐盐雾涂层中试转产移交"
              onChange={(event) => patchForm({ title: event.target.value })}
            />
            {errors.title ? (
              <p className="text-[11px] text-status-overdue">{errors.title}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-version" className="text-[12px] text-foreground">
              最终技术方案版本
            </Label>
            <Input
              id="transfer-version"
              value={form.solutionVersion}
              maxLength={60}
              placeholder="如：V2.1"
              onChange={(event) => patchForm({ solutionVersion: event.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] text-foreground">移交日期</Label>
            <DateField
              value={form.transferredAt}
              onChange={(value) => patchForm({ transferredAt: value })}
              placeholder="选择移交日期"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="transfer-scope" className="text-[12px] text-foreground">
              适用范围
            </Label>
            <Textarea
              id="transfer-scope"
              value={form.scope}
              rows={2}
              placeholder="说明产品适用的场景、基材与工艺条件"
              onChange={(event) => patchForm({ scope: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="transfer-process" className="text-[12px] text-foreground">
              生产工艺
            </Label>
            <Textarea
              id="transfer-process"
              value={form.process}
              rows={3}
              placeholder="记录分散、研磨、调漆等关键工艺参数"
              onChange={(event) => patchForm({ process: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="transfer-material" className="text-[12px] text-foreground">
              原料及检验要求
            </Label>
            <Textarea
              id="transfer-material"
              value={form.materialRequirement}
              rows={2}
              placeholder="列出关键原料牌号、供应商与入厂检验要求"
              onChange={(event) => patchForm({ materialRequirement: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="transfer-inspection" className="text-[12px] text-foreground">
              成品检验要求
            </Label>
            <Textarea
              id="transfer-inspection"
              value={form.inspectionRequirement}
              rows={2}
              placeholder="成品出厂检验项目与判定标准"
              onChange={(event) => patchForm({ inspectionRequirement: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="transfer-status" className="text-[12px] text-foreground">
              实际移交情况
            </Label>
            <Textarea
              id="transfer-status"
              value={form.actualStatus}
              rows={2}
              placeholder="记录已移交内容、遗留事项与接手人反馈"
              onChange={(event) => patchForm({ actualStatus: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="transfer-note" className="text-[12px] text-foreground">
              移交文件说明
            </Label>
            <Textarea
              id="transfer-note"
              value={form.fileNote}
              rows={2}
              placeholder="说明随移交提交的工艺文件、检验规程与图纸清单"
              onChange={(event) => patchForm({ fileNote: event.target.value })}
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
            {mutation.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TransferFormDialog;
