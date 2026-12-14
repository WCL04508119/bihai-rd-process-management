import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  DEPARTMENTS,
  PLAN_STATUSES,
  PLAN_STATUS_LABELS,
  type CreatePlanRequest,
  type PlanRecord,
  type PlanStatus,
} from '@shared/api.interface';
import { createPlan, updatePlan } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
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
import { buildYearOptions } from './planOptions';

interface PlanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: PlanRecord | null;
}

interface PlanFormState {
  planYear: string;
  department: string;
  topic: string;
  objective: string;
  ownerId: string | null;
  ownerName: string | null;
  dueDate: string | null;
  projectId: string | null;
  status: PlanStatus;
  note: string;
}

interface PlanFormErrors {
  planYear?: string;
  department?: string;
  topic?: string;
}

const buildInitial = (plan: PlanRecord | null): PlanFormState => ({
  planYear: String(plan?.planYear ?? dayjs().year()),
  department: plan?.department ?? DEPARTMENTS[0],
  topic: plan?.topic ?? '',
  objective: plan?.objective ?? '',
  ownerId: plan?.ownerId ?? null,
  ownerName: plan?.ownerName ?? null,
  dueDate: plan?.dueDate ?? null,
  projectId: plan?.projectId ?? null,
  status: plan?.status ?? 'planned',
  note: plan?.note ?? '',
});

const PlanFormDialog = ({ open, onOpenChange, plan }: PlanFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PlanFormState>(() => buildInitial(plan));
  const [errors, setErrors] = useState<PlanFormErrors>({});
  const yearOptions = buildYearOptions();

  useEffect(() => {
    if (!open) return;
    setForm(buildInitial(plan));
    setErrors({});
  }, [open, plan]);

  const mutation = useMutation({
    mutationFn: (body: CreatePlanRequest) =>
      plan ? updatePlan(plan.id, body) : createPlan(body),
    retry: false,
    onSuccess: async () => {
      toast.success(plan ? '年度计划已更新' : '研发课题已登记');
      await queryClient.invalidateQueries({ queryKey: ['plans'] });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '年度计划保存失败')),
  });

  const patchForm = (patch: Partial<PlanFormState>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = () => {
    const nextErrors: PlanFormErrors = {};
    if (!form.planYear) nextErrors.planYear = '请选择计划年度';
    if (!form.department) nextErrors.department = '请选择所属部门';
    if (!form.topic.trim()) nextErrors.topic = '请填写研发课题名称';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body: CreatePlanRequest = {
      planYear: Number(form.planYear),
      department: form.department,
      topic: form.topic.trim(),
      objective: form.objective.trim() || undefined,
      ownerId: form.ownerId,
      ownerName: form.ownerName,
      dueDate: form.dueDate,
      projectId: form.projectId,
      status: form.status,
      note: form.note.trim() || undefined,
    };
    mutation.mutate(body);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[16px]">
            {plan ? '编辑年度计划' : '登记研发课题'}
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            年度计划用于把后续年度的研发课题与实际项目档案关联，便于跟踪课题推进情况。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="plan-year" className="text-[12px] text-foreground">
              计划年度 <span className="text-status-overdue">*</span>
            </Label>
            <Select
              value={form.planYear}
              onValueChange={(value) => patchForm({ planYear: value })}
            >
              <SelectTrigger id="plan-year" className="w-full">
                <SelectValue placeholder="选择年度" />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map((year) => (
                  <SelectItem key={year} value={String(year)}>
                    {year} 年
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.planYear ? (
              <p className="text-[11px] text-status-overdue">{errors.planYear}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan-department" className="text-[12px] text-foreground">
              所属部门 <span className="text-status-overdue">*</span>
            </Label>
            <Select
              value={form.department}
              onValueChange={(value) => patchForm({ department: value })}
            >
              <SelectTrigger id="plan-department" className="w-full">
                <SelectValue placeholder="选择部门" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((department) => (
                  <SelectItem key={department} value={department}>
                    {department}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.department ? (
              <p className="text-[11px] text-status-overdue">{errors.department}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-topic" className="text-[12px] text-foreground">
              研发课题 <span className="text-status-overdue">*</span>
            </Label>
            <Input
              id="plan-topic"
              value={form.topic}
              maxLength={200}
              placeholder="如：耐高温环氧防腐涂层体系开发"
              onChange={(event) => patchForm({ topic: event.target.value })}
            />
            {errors.topic ? (
              <p className="text-[11px] text-status-overdue">{errors.topic}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-objective" className="text-[12px] text-foreground">
              课题目标
            </Label>
            <Textarea
              id="plan-objective"
              value={form.objective}
              rows={3}
              placeholder="描述课题要达成的技术目标与考核指标"
              onChange={(event) => patchForm({ objective: event.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] text-foreground">负责人</Label>
            <AppUserSelect
              value={form.ownerId}
              onChange={(next: string | null) => patchForm({ ownerId: next })}
              onSelectUser={(user) => patchForm({ ownerName: user?.displayName ?? null })}
              placeholder="选择课题负责人"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] text-foreground">预计完成日期</Label>
            <DateField
              value={form.dueDate}
              onChange={(value) => patchForm({ dueDate: value })}
              placeholder="选择预计完成日期"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] text-foreground">关联项目</Label>
            <div className="flex items-center gap-1">
              <ProjectSelect
                value={form.projectId}
                onChange={(value) => patchForm({ projectId: value })}
                placeholder="选择已立项项目"
                className="w-full"
              />
              {form.projectId ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="取消关联项目"
                  className="size-8 shrink-0"
                  onClick={() => patchForm({ projectId: null })}
                >
                  <X className="size-3.5" />
                </Button>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan-status" className="text-[12px] text-foreground">
              课题状态
            </Label>
            <Select
              value={form.status}
              onValueChange={(value) => patchForm({ status: value as PlanStatus })}
            >
              <SelectTrigger id="plan-status" className="w-full">
                <SelectValue placeholder="选择状态" />
              </SelectTrigger>
              <SelectContent>
                {PLAN_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {PLAN_STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-note" className="text-[12px] text-foreground">
              备注
            </Label>
            <Textarea
              id="plan-note"
              value={form.note}
              rows={2}
              placeholder="填写课题来源、协作部门等补充说明"
              onChange={(event) => patchForm({ note: event.target.value })}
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

export default PlanFormDialog;
