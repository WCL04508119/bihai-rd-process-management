import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardList, Layers, Save, Send, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  EXPERIMENT_DATA_SOURCES,
  EXPERIMENT_DATA_SOURCE_LABELS,
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  TARGET_RESULTS,
  TARGET_RESULT_LABELS,
  type CreateExperimentRequest,
  type ExperimentDataSource,
  type ExperimentMetricField,
  type ProjectStage,
  type TargetResult,
} from '@shared/api.interface';
import { createExperiment, fetchExperiment, fetchTemplates } from '@client/src/api/lab';
import { fetchProjectDetail } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import DateField from '@client/src/components/common/DateField';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import MetricFieldsEditor from './components/MetricFieldsEditor';
import { splitSampleCodes } from './components/experimentUtils';

interface ExperimentFormState {
  projectId: string;
  title: string;
  stage: ProjectStage;
  templateId: string | null;
  templateName: string | null;
  templateVersion: number | null;
  templateFields: ExperimentMetricField[];
  experimenterId: string | null;
  experimenterName: string | null;
  occurredAt: string | null;
  location: string;
  purpose: string;
  plannedSteps: string;
  environment: string;
  equipment: string;
  sampleCodesText: string;
  batchNo: string;
  solutionVersion: string;
  materialBatch: string;
  dataSource: ExperimentDataSource;
  observations: string;
  calculated: string;
  conclusion: string;
  reachedTarget: TargetResult;
  failureReason: string;
  anomaly: string;
  improvement: string;
  parentExperimentId: string | null;
}

interface ExperimentDraft {
  savedAt: string;
  form: Partial<ExperimentFormState>;
}

const createEmptyForm = (projectId: string): ExperimentFormState => ({
  projectId,
  title: '',
  stage: 'experiment',
  templateId: null,
  templateName: null,
  templateVersion: null,
  templateFields: [],
  experimenterId: null,
  experimenterName: null,
  occurredAt: null,
  location: '',
  purpose: '',
  plannedSteps: '',
  environment: '',
  equipment: '',
  sampleCodesText: '',
  batchNo: '',
  solutionVersion: '',
  materialBatch: '',
  dataSource: 'manual',
  observations: '',
  calculated: '',
  conclusion: '',
  reachedTarget: 'unknown',
  failureReason: '',
  anomaly: '',
  improvement: '',
  parentExperimentId: null,
});

const readDraft = (key: string): ExperimentDraft | null => {
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as { savedAt?: unknown; form?: unknown };
    if (typeof candidate.savedAt !== 'string') return null;
    if (typeof candidate.form !== 'object' || candidate.form === null) return null;
    return {
      savedAt: candidate.savedAt,
      form: { ...(candidate.form as Partial<ExperimentFormState>) },
    };
  } catch {
    return null;
  }
};

const formatMoment = (value: string): string => value.replace('T', ' ').slice(0, 16);

const FieldLabel = ({
  htmlFor,
  text,
  required = false,
}: {
  htmlFor?: string;
  text: string;
  required?: boolean;
}) => (
  <Label htmlFor={htmlFor} className="text-[12px] text-foreground">
    {text}
    {required ? <span className="text-status-overdue">*</span> : null}
  </Label>
);

const ExperimentCreatePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const projectIdParam = searchParams.get('projectId') ?? '';
  const fromId = searchParams.get('from') ?? '';

  const draftKey = useMemo(
    () => `experiment-draft:${projectIdParam || 'none'}:${fromId || 'new'}`,
    [projectIdParam, fromId],
  );

  const [form, setForm] = useState<ExperimentFormState>(() => createEmptyForm(projectIdParam));
  const [draft, setDraft] = useState<ExperimentDraft | null>(() => readDraft(draftKey));
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const editedRef = useRef(false);
  const parentAppliedRef = useRef(false);
  const stageTouchedRef = useRef(false);

  const update = useCallback((patch: Partial<ExperimentFormState>) => {
    editedRef.current = true;
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const parentQuery = useQuery({
    queryKey: ['experiment', fromId],
    queryFn: () => fetchExperiment(fromId),
    enabled: !!fromId,
    retry: false,
  });

  const templatesQuery = useQuery({
    queryKey: ['templates', 'experiment'],
    queryFn: () => fetchTemplates({ category: 'experiment' }),
    retry: false,
  });

  const projectQuery = useQuery({
    queryKey: ['project', form.projectId],
    queryFn: () => fetchProjectDetail(form.projectId),
    enabled: !!form.projectId,
    retry: false,
  });

  const parent = parentQuery.data;

  useEffect(() => {
    if (!parent || parentAppliedRef.current) return;
    parentAppliedRef.current = true;
    stageTouchedRef.current = true;
    setForm((prev) => ({
      ...prev,
      projectId: parent.projectId,
      title: `${parent.title}（迭代）`,
      stage: parent.stage,
      templateId: parent.templateId,
      templateName: parent.templateName,
      templateVersion: parent.templateVersion,
      templateFields: (parent.templateFields ?? []).map((field) => ({ ...field })),
      experimenterId: parent.experimenterId,
      experimenterName: parent.experimenterName,
      occurredAt: parent.occurredAt,
      location: parent.location ?? '',
      purpose: parent.purpose ?? '',
      plannedSteps: parent.plannedSteps ?? '',
      environment: parent.environment ?? '',
      equipment: parent.equipment ?? '',
      sampleCodesText: parent.sampleCodes.join(', '),
      batchNo: parent.batchNo ?? '',
      solutionVersion: parent.solutionVersion ?? '',
      materialBatch: parent.materialBatch ?? '',
      dataSource: parent.dataSource,
      observations: parent.observations ?? '',
      calculated: parent.calculated ?? '',
      conclusion: parent.conclusion ?? '',
      reachedTarget: parent.reachedTarget,
      failureReason: parent.failureReason ?? '',
      anomaly: parent.anomaly ?? '',
      improvement: parent.improvement ?? '',
      parentExperimentId: parent.id,
    }));
  }, [parent]);

  useEffect(() => {
    const project = projectQuery.data;
    if (!project || stageTouchedRef.current) return;
    setForm((prev) => ({ ...prev, stage: project.stage }));
  }, [projectQuery.data]);

  useEffect(() => {
    if (!editedRef.current) return;
    const timer = setTimeout(() => {
      const moment = new Date().toISOString();
      window.localStorage.setItem(draftKey, JSON.stringify({ savedAt: moment, form }));
      setSavedAt(moment);
    }, 800);
    return () => clearTimeout(timer);
  }, [form, draftKey]);

  const saveMutation = useMutation({
    mutationFn: (payload: CreateExperimentRequest) => createExperiment(payload),
    retry: false,
    onSuccess: async (record, variables) => {
      window.localStorage.removeItem(draftKey);
      await queryClient.invalidateQueries({ queryKey: ['experiments'] });
      toast.success(variables.submitNow ? '实验已提交，记录已生效' : '实验草稿已保存');
      navigate(`/experiments/${record.id}`);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '保存失败')),
  });

  const templates = templatesQuery.data ?? [];
  const templatePlaceholder = templatesQuery.isLoading
    ? '加载模板…'
    : templates.length === 0
      ? '暂无实验指标模板，可在系统管理中创建'
      : '选择实验指标模板';

  const handleProjectChange = (next: string) => {
    stageTouchedRef.current = false;
    update({ projectId: next });
  };

  const handleTemplateChange = (next: string) => {
    const template = templates.find((item) => item.id === next);
    if (!template) return;
    const existing = new Map(form.templateFields.map((field) => [field.key, field]));
    const custom = form.templateFields.filter((field) => field.key.startsWith('custom-'));
    const fields: ExperimentMetricField[] = template.fields.map((field) => ({
      ...field,
      value: existing.get(field.key)?.value ?? '',
      origin: existing.get(field.key)?.origin ?? 'manual',
    }));
    update({
      templateId: template.id,
      templateName: template.name,
      templateVersion: template.version,
      templateFields: [...fields, ...custom],
    });
  };

  const buildPayload = (submitNow: boolean): CreateExperimentRequest => ({
    projectId: form.projectId,
    title: form.title.trim(),
    stage: form.stage,
    templateId: form.templateId,
    templateName: form.templateName,
    templateVersion: form.templateVersion,
    templateFields: form.templateFields,
    experimenterId: form.experimenterId,
    experimenterName: form.experimenterName,
    occurredAt: form.occurredAt ?? '',
    location: form.location.trim() || undefined,
    purpose: form.purpose.trim() || undefined,
    plannedSteps: form.plannedSteps.trim() || undefined,
    environment: form.environment.trim() || undefined,
    equipment: form.equipment.trim() || undefined,
    sampleCodes: splitSampleCodes(form.sampleCodesText),
    batchNo: form.batchNo.trim() || undefined,
    solutionId: null,
    solutionVersion: form.solutionVersion.trim() || undefined,
    materialBatch: form.materialBatch.trim() || undefined,
    dataSource: form.dataSource,
    observations: form.observations.trim() || undefined,
    calculated: form.calculated.trim() || undefined,
    conclusion: form.conclusion.trim() || undefined,
    reachedTarget: form.reachedTarget,
    failureReason: form.failureReason.trim() || undefined,
    anomaly: form.anomaly.trim() || undefined,
    improvement: form.improvement.trim() || undefined,
    parentExperimentId: form.parentExperimentId,
    submitNow,
  });

  const handleSave = (submitNow: boolean) => {
    if (!form.projectId) {
      setFormError('请选择所属项目后再保存');
      return;
    }
    if (!form.title.trim()) {
      setFormError('请填写实验标题');
      return;
    }
    if (!form.occurredAt) {
      setFormError('请选择发生日期');
      return;
    }
    setFormError(null);
    saveMutation.mutate(buildPayload(submitNow));
  };

  const restoreDraft = () => {
    if (!draft) return;
    editedRef.current = true;
    setForm((prev) => ({ ...prev, ...draft.form }));
    setDraft(null);
  };

  const discardDraft = () => {
    window.localStorage.removeItem(draftKey);
    setDraft(null);
    setSavedAt(null);
  };

  if (parentQuery.isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader title="新建实验" description="正在载入上一实验的字段与指标…" />
        <div className="space-y-3 rounded-md border border-border bg-card p-4">
          <Skeleton className="h-5 w-1/4" />
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (fromId && parentQuery.isError) {
    return (
      <div className="space-y-5">
        <PageHeader title="新建实验" description="上一实验记录加载失败，无法复制迭代。" />
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border px-4 py-12">
          <p className="text-[12px] text-muted-foreground">父实验记录加载失败，请重试或返回列表。</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => void parentQuery.refetch()}>
              重新加载
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/experiments">返回实验记录中心</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        title={fromId ? '复制迭代新建实验' : '新建实验'}
        description="提交后立即生效；修改已提交记录会生成新版本并保留原记录。"
        actions={
          <Button asChild size="sm" variant="outline">
            <Link to="/experiments">
              <ArrowLeft className="size-4" />
              返回列表
            </Link>
          </Button>
        }
      />

      {fromId && parent ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/20 bg-accent px-4 py-2.5 text-[12px]">
          <Layers className="size-3.5 text-primary" />
          <span className="text-muted-foreground">基于上一实验复制：</span>
          <Link
            to={`/experiments/${parent.id}`}
            className="text-primary underline-offset-2 hover:underline"
          >
            {parent.code} {parent.title}
          </Link>
          <span className="text-muted-foreground">指标与结论已带入，可按本次结果调整。</span>
        </div>
      ) : null}

      {draft ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-status-warning/30 bg-status-warning/5 px-4 py-2.5">
          <div className="flex items-center gap-2 text-[12px] text-foreground">
            <ClipboardList className="size-3.5 text-status-warning" />
            发现未提交的草稿
            <span className="tnum text-muted-foreground">（{formatMoment(draft.savedAt)}）</span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={restoreDraft}>
              <Undo2 className="size-3" />
              恢复草稿
            </Button>
            <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={discardDraft}>
              丢弃
            </Button>
          </div>
        </div>
      ) : null}

      <SectionCard
        title="基础识别信息"
        description="项目、标题与发生日期为必填项，编号由系统按实验记录序列自动生成。"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel text="所属项目" required />
            <ProjectSelect value={form.projectId || null} onChange={handleProjectChange} />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-title" text="实验标题" required />
            <Input
              id="experiment-title"
              className="h-9 text-[13px]"
              placeholder="例如：环氧底漆配方 A3 盐雾 500h 验证"
              value={form.title}
              onChange={(event) => update({ title: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel text="研发阶段" />
            <Select
              value={form.stage}
              onValueChange={(next) => {
                const stage = PROJECT_STAGES.find((item) => item === next);
                if (!stage) return;
                stageTouchedRef.current = true;
                update({ stage });
              }}
            >
              <SelectTrigger className="h-9 w-full text-[13px]">
                <SelectValue placeholder="选择阶段" />
              </SelectTrigger>
              <SelectContent>
                {PROJECT_STAGES.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    {PROJECT_STAGE_LABELS[stage]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <FieldLabel text="实验人" />
            <AppUserSelect
              value={form.experimenterId}
              onChange={(next: string | null) => update({ experimenterId: next })}
              onSelectUser={(user) => update({ experimenterName: user?.displayName ?? null })}
              placeholder={form.experimenterName ?? '选择实验人（默认当前用户）'}
              className="w-full"
            />
            {form.experimenterName ? (
              <p className="text-[11px] text-muted-foreground">
                当前实验人：{form.experimenterName}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <FieldLabel text="发生日期" required />
            <DateField value={form.occurredAt} onChange={(next) => update({ occurredAt: next })} />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-location" text="实验地点" />
            <Input
              id="experiment-location"
              className="h-9 text-[13px]"
              placeholder="例如：涂料实验室 2F 恒温间"
              value={form.location}
              onChange={(event) => update({ location: event.target.value })}
            />
          </div>
          <div className="space-y-1.5 lg:col-span-2">
            <FieldLabel htmlFor="experiment-purpose" text="实验目的" />
            <Textarea
              id="experiment-purpose"
              rows={2}
              className="text-[13px]"
              placeholder="说明本次实验想验证的假设与判定目标"
              value={form.purpose}
              onChange={(event) => update({ purpose: event.target.value })}
            />
          </div>
          <div className="space-y-1.5 lg:col-span-2">
            <FieldLabel htmlFor="experiment-steps" text="计划步骤" />
            <Textarea
              id="experiment-steps"
              rows={3}
              className="text-[13px]"
              placeholder="按顺序列出配比、施工条件、养护与检测步骤"
              value={form.plannedSteps}
              onChange={(event) => update({ plannedSteps: event.target.value })}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="环境与对象" description="记录实验条件、样品与批次，便于后续按样品编号追溯。">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-environment" text="环境条件" />
            <Input
              id="experiment-environment"
              className="h-9 text-[13px]"
              placeholder="例如：23±2℃，RH 50±5%"
              value={form.environment}
              onChange={(event) => update({ environment: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-equipment" text="仪器设备" />
            <Input
              id="experiment-equipment"
              className="h-9 text-[13px]"
              placeholder="例如：盐雾箱 YWX-150、拉力机 CMT-5105"
              value={form.equipment}
              onChange={(event) => update({ equipment: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-samples" text="样品编号" />
            <Input
              id="experiment-samples"
              className="tnum h-9 text-[13px]"
              placeholder="多个编号用逗号分隔，如 S-001, S-002"
              value={form.sampleCodesText}
              onChange={(event) => update({ sampleCodesText: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-batch" text="批次号" />
            <Input
              id="experiment-batch"
              className="tnum h-9 text-[13px]"
              placeholder="例如：B2026-0311"
              value={form.batchNo}
              onChange={(event) => update({ batchNo: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-solution" text="关联技术方案版本" />
            <Input
              id="experiment-solution"
              className="h-9 text-[13px]"
              placeholder="例如：配方方案 v3"
              value={form.solutionVersion}
              onChange={(event) => update({ solutionVersion: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-material" text="原料批次" />
            <Input
              id="experiment-material"
              className="tnum h-9 text-[13px]"
              placeholder="例如：环氧树脂 E51 / 批次 M-2026-08"
              value={form.materialBatch}
              onChange={(event) => update({ materialBatch: event.target.value })}
            />
          </div>
          <div className="space-y-1.5 lg:col-span-2">
            <FieldLabel text="实验模板" />
            <Select
              value={form.templateId ?? undefined}
              onValueChange={handleTemplateChange}
              disabled={templatesQuery.isLoading}
            >
              <SelectTrigger className="h-9 w-full text-[13px]">
                <SelectValue placeholder={templatePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {templates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    {template.name}
                    <span className="tnum ml-1 text-[11px] text-muted-foreground">
                      v{template.version}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.templateName ? (
              <p className="text-[11px] text-muted-foreground">
                已带出模板「{form.templateName}」v{form.templateVersion ?? 1} 的字段快照
              </p>
            ) : null}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="指标数据"
        description="按模板字段逐项录入数值，并标注该数值的来源；也可手工添加模板外的自定义指标。"
      >
        <div className="mb-3 max-w-[260px] space-y-1.5">
          <FieldLabel text="记录数据来源" />
          <Select
            value={form.dataSource}
            onValueChange={(next) => {
              const source = EXPERIMENT_DATA_SOURCES.find((item) => item === next);
              if (source) update({ dataSource: source });
            }}
          >
            <SelectTrigger className="h-9 w-full text-[13px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXPERIMENT_DATA_SOURCES.map((source) => (
                <SelectItem key={source} value={source}>
                  {EXPERIMENT_DATA_SOURCE_LABELS[source]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <MetricFieldsEditor
          fields={form.templateFields}
          onChange={(fields) => update({ templateFields: fields })}
        />
      </SectionCard>

      <SectionCard title="观察与计算" description="保留原始观察数据与由此得出的计算结果，便于复核。">
        <div className="grid gap-4">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-observations" text="原始观察数据" />
            <Textarea
              id="experiment-observations"
              rows={4}
              className="text-[13px]"
              placeholder="记录现象、异常点、平行样差异等原始信息"
              value={form.observations}
              onChange={(event) => update({ observations: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-calculated" text="计算结果" />
            <Textarea
              id="experiment-calculated"
              rows={3}
              className="text-[13px]"
              placeholder="记录由原始数据计算得到的指标值、平均值与偏差"
              value={form.calculated}
              onChange={(event) => update({ calculated: event.target.value })}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="实验结论"
        description="失败或终止的实验同样可保存，并记录原因与改进措施沉淀为经验。"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5 lg:col-span-2">
            <FieldLabel htmlFor="experiment-conclusion" text="结论" />
            <Textarea
              id="experiment-conclusion"
              rows={3}
              className="text-[13px]"
              placeholder="给出本次实验是否支持假设的判断与关键数据依据"
              value={form.conclusion}
              onChange={(event) => update({ conclusion: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel text="是否达到目标" />
            <Select
              value={form.reachedTarget}
              onValueChange={(next) => {
                const result = TARGET_RESULTS.find((item) => item === next);
                if (result) update({ reachedTarget: result });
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
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-failure" text="失败原因" />
            <Input
              id="experiment-failure"
              className="h-9 text-[13px]"
              placeholder="未达目标时记录主要原因"
              value={form.failureReason}
              onChange={(event) => update({ failureReason: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-anomaly" text="异常现象" />
            <Input
              id="experiment-anomaly"
              className="h-9 text-[13px]"
              placeholder="例如：试片边缘起泡、固化不完全"
              value={form.anomaly}
              onChange={(event) => update({ anomaly: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="experiment-improvement" text="拟改进措施" />
            <Input
              id="experiment-improvement"
              className="h-9 text-[13px]"
              placeholder="下一步的配比、工艺或验证调整"
              value={form.improvement}
              onChange={(event) => update({ improvement: event.target.value })}
            />
          </div>
        </div>
      </SectionCard>

      <div className="sticky bottom-0 z-20 rounded-md border border-border bg-background/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] text-muted-foreground">
              {savedAt ? (
                <span className="tnum">草稿已自动保存 {formatMoment(savedAt)}</span>
              ) : (
                '输入变化后 800ms 自动保存本地草稿'
              )}
            </div>
            {formError ? <p className="text-[12px] text-status-overdue">{formError}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saveMutation.isPending}
              onClick={() => handleSave(false)}
            >
              <Save className="size-4" />
              保存草稿
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saveMutation.isPending}
              onClick={() => handleSave(true)}
            >
              <Send className="size-4" />
              {saveMutation.isPending ? '提交中…' : '提交实验'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExperimentCreatePage;
