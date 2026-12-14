import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  SAMPLE_STATUS_LABELS,
  SAMPLE_STATUSES,
  type CreateSampleRequest,
  type SampleRecord,
  type SampleStatus,
} from '@shared/api.interface';
import { createSample } from '@client/src/api/lab';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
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
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import { FormField, optionalText, toSampleStatus } from '@client/src/pages/testing/components/shared';

interface SampleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProjectId: string | null;
}

interface SourceOption {
  value: string;
  label: string;
}

const SOURCE_OPTIONS: SourceOption[] = [
  { value: 'experiment', label: '实验' },
  { value: 'pilot', label: '中试' },
  { value: 'other', label: '其他' },
];

interface SampleFormState {
  projectId: string;
  name: string;
  code: string;
  batchNo: string;
  sourceType: string;
  sourceLabel: string;
  producedAt: string;
  quantity: string;
  custodian: string;
  status: SampleStatus;
  location: string;
  note: string;
}

const EMPTY_FORM: SampleFormState = {
  projectId: '',
  name: '',
  code: '',
  batchNo: '',
  sourceType: 'experiment',
  sourceLabel: '',
  producedAt: '',
  quantity: '',
  custodian: '',
  status: 'produced',
  location: '',
  note: '',
};

const SampleFormDialog = ({ open, onOpenChange, defaultProjectId }: SampleFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SampleFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY_FORM, projectId: defaultProjectId ?? '' });
      setFormError(null);
    }
  }, [open, defaultProjectId]);

  const updateForm = (patch: Partial<SampleFormState>) =>
    setForm((prev: SampleFormState) => ({ ...prev, ...patch }));

  const createMutation = useMutation({
    mutationFn: () => {
      const body: CreateSampleRequest = {
        projectId: form.projectId,
        name: form.name.trim(),
        code: optionalText(form.code),
        batchNo: optionalText(form.batchNo),
        sourceType: form.sourceType,
        sourceLabel: optionalText(form.sourceLabel),
        producedAt: form.producedAt === '' ? null : form.producedAt,
        quantity: optionalText(form.quantity),
        custodian: optionalText(form.custodian),
        status: form.status,
        location: optionalText(form.location),
        note: optionalText(form.note),
      };
      return createSample(body);
    },
    retry: false,
    onSuccess: async (record: SampleRecord) => {
      toast.success(`样品 ${record.code} 已建档`);
      onOpenChange(false);
      await queryClient.invalidateQueries({ queryKey: ['samples'] });
    },
    onError: (error: unknown) => {
      setFormError(getApiErrorMessage(error, '保存失败，请稍后重试'));
      toast.error(getApiErrorMessage(error, '保存失败'));
    },
  });

  const submit = () => {
    if (form.projectId === '' || form.name.trim() === '') {
      setFormError('请选择所属项目并填写样品名称');
      return;
    }
    setFormError(null);
    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>新增样品</DialogTitle>
          <DialogDescription>
            样品编号留空时由系统按年度自动生成；编号在实验、中试、检测与现场应用中保持一致才能追溯全链路。
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="所属项目" required>
            <ProjectSelect
              value={form.projectId === '' ? null : form.projectId}
              onChange={(value: string) => updateForm({ projectId: value })}
            />
          </FormField>
          <FormField label="样品名称" required>
            <Input
              value={form.name}
              onChange={(event) => updateForm({ name: event.target.value })}
              placeholder="如 环氧富锌底漆试片"
              aria-label="样品名称"
              className="h-9"
            />
          </FormField>
          <FormField label="样品编号" hint="留空自动生成">
            <Input
              value={form.code}
              onChange={(event) => updateForm({ code: event.target.value })}
              placeholder="自动生成"
              aria-label="样品编号"
              className="tnum h-9"
            />
          </FormField>
          <FormField label="批次号">
            <Input
              value={form.batchNo}
              onChange={(event) => updateForm({ batchNo: event.target.value })}
              placeholder="如 B2603-01"
              aria-label="批次号"
              className="tnum h-9"
            />
          </FormField>
          <FormField label="来源类型">
            <Select
              value={form.sourceType}
              onValueChange={(value: string) => updateForm({ sourceType: value })}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择来源" />
              </SelectTrigger>
              <SelectContent>
                {SOURCE_OPTIONS.map((option: SourceOption) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="当前状态">
            <Select
              value={form.status}
              onValueChange={(value: string) => updateForm({ status: toSampleStatus(value) })}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择状态" />
              </SelectTrigger>
              <SelectContent>
                {SAMPLE_STATUSES.map((value: SampleStatus) => (
                  <SelectItem key={value} value={value}>
                    {SAMPLE_STATUS_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="来源说明" className="sm:col-span-2">
            <Input
              value={form.sourceLabel}
              onChange={(event) => updateForm({ sourceLabel: event.target.value })}
              placeholder="如 实验 EXP-2026-012 制备 / 中试 PIL 产出"
              aria-label="来源说明"
              className="h-9"
            />
          </FormField>
          <FormField label="产生日期">
            <DateField
              value={form.producedAt === '' ? null : form.producedAt}
              onChange={(value) => updateForm({ producedAt: value ?? '' })}
            />
          </FormField>
          <FormField label="数量">
            <Input
              value={form.quantity}
              onChange={(event) => updateForm({ quantity: event.target.value })}
              placeholder="如 12 片 / 500 g"
              aria-label="数量"
              className="h-9"
            />
          </FormField>
          <FormField label="保管人">
            <Input
              value={form.custodian}
              onChange={(event) => updateForm({ custodian: event.target.value })}
              placeholder="填写保管人姓名"
              aria-label="保管人"
              className="h-9"
            />
          </FormField>
          <FormField label="存放位置">
            <Input
              value={form.location}
              onChange={(event) => updateForm({ location: event.target.value })}
              placeholder="如 样品柜 A-03"
              aria-label="存放位置"
              className="h-9"
            />
          </FormField>
          <FormField label="备注" className="sm:col-span-2">
            <Textarea
              value={form.note}
              onChange={(event) => updateForm({ note: event.target.value })}
              rows={2}
              placeholder="制备条件、外观或其他说明"
              aria-label="备注"
            />
          </FormField>
        </div>
        {formError ? (
          <p className="rounded-md border border-status-overdue/30 bg-status-overdue/10 px-3 py-2 text-[12px] text-status-overdue">
            {formError}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button type="button" onClick={submit} disabled={createMutation.isPending}>
            {createMutation.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SampleFormDialog;
