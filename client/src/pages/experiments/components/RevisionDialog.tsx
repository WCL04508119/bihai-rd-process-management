import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  TARGET_RESULTS,
  TARGET_RESULT_LABELS,
  type ExperimentRecord,
  type TargetResult,
  type UpdateExperimentRequest,
} from '@shared/api.interface';
import { updateExperiment } from '@client/src/api/lab';
import { getApiErrorMessage } from '@client/src/api/client';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';

interface RevisionDialogProps {
  experiment: ExperimentRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const RevisionDialog = ({ experiment, open, onOpenChange }: RevisionDialogProps) => {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [title, setTitle] = useState(experiment.title);
  const [conclusion, setConclusion] = useState(experiment.conclusion ?? '');
  const [observations, setObservations] = useState(experiment.observations ?? '');
  const [reachedTarget, setReachedTarget] = useState<TargetResult>(experiment.reachedTarget);
  const [metricValues, setMetricValues] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const fields = useMemo(() => experiment.templateFields ?? [], [experiment.templateFields]);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setTitle(experiment.title);
    setConclusion(experiment.conclusion ?? '');
    setObservations(experiment.observations ?? '');
    setReachedTarget(experiment.reachedTarget);
    const initial: Record<string, string> = {};
    fields.forEach((field) => {
      initial[field.key] = field.value ?? '';
    });
    setMetricValues(initial);
    setFormError(null);
  }, [open, experiment, fields]);

  const mutation = useMutation({
    mutationFn: (payload: UpdateExperimentRequest) => updateExperiment(experiment.id, payload),
    retry: false,
    onSuccess: async () => {
      toast.success('已生成新版本，原记录已保留');
      await queryClient.invalidateQueries({ queryKey: ['experiment', experiment.id] });
      await queryClient.invalidateQueries({ queryKey: ['experiment-revisions', experiment.id] });
      await queryClient.invalidateQueries({ queryKey: ['experiments'] });
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '修订失败')),
  });

  const handleSubmit = () => {
    if (!reason.trim()) {
      setFormError('请填写修订原因');
      return;
    }

    const patch: UpdateExperimentRequest = { changeReason: reason.trim() };
    const nextTitle = title.trim();
    if (nextTitle && nextTitle !== experiment.title) patch.title = nextTitle;
    if (conclusion !== (experiment.conclusion ?? '')) patch.conclusion = conclusion;
    if (observations !== (experiment.observations ?? '')) patch.observations = observations;
    if (reachedTarget !== experiment.reachedTarget) patch.reachedTarget = reachedTarget;

    const metricsChanged = fields.some(
      (field) => (metricValues[field.key] ?? '') !== (field.value ?? ''),
    );
    if (metricsChanged) {
      patch.templateFields = fields.map((field) => ({
        ...field,
        value: metricValues[field.key] ?? field.value ?? '',
      }));
    }

    if (Object.keys(patch).length <= 1) {
      setFormError('未检测到字段变化，请先调整需要修订的内容');
      return;
    }

    setFormError(null);
    mutation.mutate(patch);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[16px]">修订实验记录</DialogTitle>
          <DialogDescription>
            修订会保留原记录快照并生成新版本，当前版本 v{experiment.version}。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="revision-reason" className="text-[12px] text-foreground">
              修订原因 <span className="text-status-overdue">*</span>
            </Label>
            <Input
              id="revision-reason"
              className="h-9 text-[13px]"
              placeholder="例如：补充第 3 组平行样数据，修正结论表述"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="revision-title" className="text-[12px] text-foreground">
                实验标题
              </Label>
              <Input
                id="revision-title"
                className="h-9 text-[13px]"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px] text-foreground">是否达到目标</Label>
              <Select
                value={reachedTarget}
                onValueChange={(next) => {
                  const result = TARGET_RESULTS.find((item) => item === next);
                  if (result) setReachedTarget(result);
                }}
              >
                <SelectTrigger className="h-9 w-full text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TARGET_RESULTS.map((result) => (
                    <SelectItem key={result} value={result}>
                      {TARGET_RESULT_LABELS[result]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {fields.length > 0 ? (
            <div className="space-y-2">
              <div className="text-[12px] text-foreground">指标值</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <Label
                      htmlFor={`revision-metric-${field.key}`}
                      className="text-[11px] text-muted-foreground"
                    >
                      {field.label}
                      {field.unit ? <span className="tnum">{field.unit}</span> : null}
                    </Label>
                    <Input
                      id={`revision-metric-${field.key}`}
                      type={field.type === 'number' ? 'number' : 'text'}
                      className={`h-9 text-[13px] ${field.type === 'number' ? 'tnum' : ''}`}
                      value={metricValues[field.key] ?? ''}
                      onChange={(event) =>
                        setMetricValues((prev) => ({
                          ...prev,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="revision-observations" className="text-[12px] text-foreground">
              原始观察数据
            </Label>
            <Textarea
              id="revision-observations"
              rows={3}
              className="text-[13px]"
              value={observations}
              onChange={(event) => setObservations(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="revision-conclusion" className="text-[12px] text-foreground">
              实验结论
            </Label>
            <Textarea
              id="revision-conclusion"
              rows={3}
              className="text-[13px]"
              value={conclusion}
              onChange={(event) => setConclusion(event.target.value)}
            />
          </div>

          {formError ? (
            <p className="text-[12px] text-status-overdue">{formError}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button size="sm" onClick={handleSubmit} disabled={mutation.isPending}>
            {mutation.isPending ? '提交中…' : '提交修订'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RevisionDialog;
