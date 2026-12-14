import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PlanRecord } from '@shared/api.interface';
import { updatePlan } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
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
import { Label } from '@client/src/components/ui/label';

interface LinkProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: PlanRecord | null;
}

const LinkProjectDialog = ({ open, onOpenChange, plan }: LinkProjectDialogProps) => {
  const queryClient = useQueryClient();
  const [projectId, setProjectId] = useState<string | null>(plan?.projectId ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setProjectId(plan?.projectId ?? null);
    setError(null);
  }, [open, plan]);

  const mutation = useMutation({
    mutationFn: (payload: { id: string; projectId: string }) =>
      updatePlan(payload.id, { projectId: payload.projectId }),
    retry: false,
    onSuccess: async () => {
      toast.success('年度计划已关联实际项目');
      await queryClient.invalidateQueries({ queryKey: ['plans'] });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      onOpenChange(false);
    },
    onError: (mutationError: unknown) =>
      toast.error(getApiErrorMessage(mutationError, '关联项目失败')),
  });

  const handleSubmit = () => {
    if (!plan) return;
    if (!projectId) {
      setError('请选择需要关联的项目');
      return;
    }
    setError(null);
    mutation.mutate({ id: plan.id, projectId });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[16px]">关联实际项目</DialogTitle>
          <DialogDescription className="text-[12px]">
            {plan ? `${plan.planYear} 年 · ${plan.topic}` : '把年度研发课题关联到已建立的项目档案'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label className="text-[12px] text-foreground">研发项目</Label>
          <ProjectSelect
            value={projectId}
            onChange={(value) => {
              setProjectId(value);
              setError(null);
            }}
            className="w-full"
          />
          {error ? <p className="text-[11px] text-status-overdue">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending || !plan}
            onClick={handleSubmit}
          >
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {mutation.isPending ? '关联中…' : '确认关联'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LinkProjectDialog;
