import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DEPARTMENTS,
  PROJECT_DOMAINS,
  PROJECT_DOMAIN_LABELS,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  type ProjectDetail,
  type ProjectDomain,
  type ProjectStatus,
  type UpdateProjectRequest,
} from '@shared/api.interface';
import { updateProject } from '@client/src/api/projects';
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
import { AppUserMultiSelect, AppUserSelect } from '@client/src/components/common/AppUserSelect';
import FormField, { FormAlert } from './FormField';
import { useProjectRefresh } from './hooks';

interface EditForm {
  name: string;
  domain: ProjectDomain;
  department: string;
  product: string;
  ownerId: string | null;
  memberIds: string[];
  background: string;
  objective: string;
  targetMetrics: string;
  expectedOutput: string;
  technicalRoute: string;
  planStart: string | null;
  planEnd: string | null;
  status: ProjectStatus;
  changeReason: string;
}

const buildForm = (project: ProjectDetail): EditForm => ({
  name: project.name,
  domain: project.domain,
  department: project.department,
  product: project.product ?? '',
  ownerId: project.ownerId,
  memberIds: project.memberIds,
  background: project.background ?? '',
  objective: project.objective ?? '',
  targetMetrics: project.targetMetrics ?? '',
  expectedOutput: project.expectedOutput ?? '',
  technicalRoute: project.technicalRoute ?? '',
  planStart: project.planStart ? project.planStart.slice(0, 10) : null,
  planEnd: project.planEnd ? project.planEnd.slice(0, 10) : null,
  status: project.status,
  changeReason: '',
});

interface EditProjectDialogProps {
  project: ProjectDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EditProjectDialog = ({ project, open, onOpenChange }: EditProjectDialogProps) => {
  const refresh = useProjectRefresh(project.id);
  const [form, setForm] = useState<EditForm>(() => buildForm(project));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(buildForm(project));
    setError(null);
  }, [open, project]);

  const mutation = useMutation({
    mutationFn: (body: UpdateProjectRequest) => updateProject(project.id, body),
    retry: false,
    onSuccess: async () => {
      toast.success('项目信息已更新');
      await refresh();
      onOpenChange(false);
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '项目信息保存失败')),
  });

  const submit = (): void => {
    const name = form.name.trim();
    const changeReason = form.changeReason.trim();
    if (!name) {
      setError('请填写项目名称');
      return;
    }
    if (!changeReason) {
      setError('请填写变更原因，项目信息变更需留痕');
      return;
    }
    setError(null);
    mutation.mutate({
      name,
      domain: form.domain,
      department: form.department,
      product: form.product.trim() || null,
      ownerId: form.ownerId,
      memberIds: form.memberIds,
      background: form.background.trim() || null,
      objective: form.objective.trim() || null,
      targetMetrics: form.targetMetrics.trim() || null,
      expectedOutput: form.expectedOutput.trim() || null,
      technicalRoute: form.technicalRoute.trim() || null,
      planStart: form.planStart,
      planEnd: form.planEnd,
      status: form.status,
      changeReason,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[15px]">编辑项目信息</DialogTitle>
          <DialogDescription>
            变更会写入项目时间线与审计记录，请如实填写变更原因。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <FormField label="项目名称" required>
            <Input
              value={form.name}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, name: event.target.value }))
              }
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="技术领域" required>
              <Select
                value={form.domain}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, domain: value as ProjectDomain }))
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_DOMAINS.map((domain) => (
                    <SelectItem key={domain} value={domain}>
                      {PROJECT_DOMAIN_LABELS[domain]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="承担部门" required>
              <Select
                value={form.department}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, department: value }))
                }
              >
                <SelectTrigger className="h-9">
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
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="关联产品">
              <Input
                value={form.product}
                placeholder="如 环氧防腐底漆"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, product: event.target.value }))
                }
              />
            </FormField>
            <FormField label="项目状态" required>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, status: value as ProjectStatus }))
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {PROJECT_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="负责人">
              <AppUserSelect
                value={form.ownerId}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, ownerId: value }))
                }
                placeholder="选择负责人"
              />
            </FormField>
            <FormField label="项目成员">
              <AppUserMultiSelect
                value={form.memberIds}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, memberIds: value }))
                }
                placeholder="选择成员"
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="计划开始">
              <DateField
                value={form.planStart}
                onChange={(value) => setForm((prev) => ({ ...prev, planStart: value }))}
              />
            </FormField>
            <FormField label="计划结束">
              <DateField
                value={form.planEnd}
                onChange={(value) => setForm((prev) => ({ ...prev, planEnd: value }))}
              />
            </FormField>
          </div>

          <FormField label="研发背景">
            <Textarea
              rows={2}
              value={form.background}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, background: event.target.value }))
              }
            />
          </FormField>

          <FormField label="研发目标">
            <Textarea
              rows={2}
              value={form.objective}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, objective: event.target.value }))
              }
            />
          </FormField>

          <FormField label="目标及指标">
            <Textarea
              rows={2}
              value={form.targetMetrics}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, targetMetrics: event.target.value }))
              }
            />
          </FormField>

          <FormField label="预期成果">
            <Textarea
              rows={2}
              value={form.expectedOutput}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, expectedOutput: event.target.value }))
              }
            />
          </FormField>

          <FormField label="技术路线">
            <Textarea
              rows={2}
              value={form.technicalRoute}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, technicalRoute: event.target.value }))
              }
            />
          </FormField>

          <FormField label="变更原因" required hint="写入修订与审计记录">
            <Textarea
              rows={2}
              value={form.changeReason}
              placeholder="如：客户指标调整，补充盐雾 1000h 要求"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, changeReason: event.target.value }))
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
            保存并刷新
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditProjectDialog;
