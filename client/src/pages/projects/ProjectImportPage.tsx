import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import {
  DEPARTMENTS,
  PROJECT_DOMAINS,
  PROJECT_DOMAIN_LABELS,
  PROJECT_STAGE_LABELS,
  isProjectDomain,
  type ImportProjectRequest,
  type ProjectDomain,
} from '@shared/api.interface';
import { importProject } from '@client/src/api/projects';
import { fetchSettings } from '@client/src/api/assets';
import { getApiErrorMessage } from '@client/src/api/client';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
import { Alert, AlertDescription, AlertTitle } from '@client/src/components/ui/alert';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import FieldBlock from '@client/src/pages/projects/forms/FieldBlock';
import ImportBaselineSection, {
  BASELINE_FIELD_IDS,
  EMPTY_BASELINE,
  type BaselineDraft,
} from '@client/src/pages/projects/forms/ImportBaselineSection';

interface ImportFormState {
  name: string;
  code: string;
  domain: ProjectDomain | '';
  department: string;
  ownerId: string | null;
  actualStart: string;
  actualStartUnknown: boolean;
}

const INITIAL_FORM: ImportFormState = {
  name: '',
  code: '',
  domain: '',
  department: '',
  ownerId: null,
  actualStart: '',
  actualStartUnknown: false,
};

const IDENTIFY_FIELD_IDS = {
  name: 'import-field-name',
  domain: 'import-field-domain',
  department: 'import-field-department',
  ownerId: 'import-field-owner',
} as const;

type ImportFieldKey =
  | keyof typeof IDENTIFY_FIELD_IDS
  | 'objective'
  | 'stage'
  | 'completedWork'
  | 'nextPlan';

const FIELD_IDS: Record<ImportFieldKey, string> = {
  ...IDENTIFY_FIELD_IDS,
  objective: BASELINE_FIELD_IDS.objective,
  stage: BASELINE_FIELD_IDS.stage,
  completedWork: BASELINE_FIELD_IDS.completedWork,
  nextPlan: BASELINE_FIELD_IDS.nextPlan,
};

const ERROR_ORDER: ImportFieldKey[] = [
  'name',
  'domain',
  'department',
  'ownerId',
  'objective',
  'stage',
  'completedWork',
  'nextPlan',
];

type ImportFormErrors = Partial<Record<ImportFieldKey, string>>;

const REQUIRED_CHECKLIST = [
  '项目名称',
  '所属部门',
  '负责人（默认本人）',
  '研发目标',
  '当前阶段',
  '已完成情况',
  '下一步计划',
];

const trimmed = (value: string): string | undefined => {
  const next = value.trim();
  return next.length > 0 ? next : undefined;
};

const validate = (
  form: ImportFormState,
  baseline: BaselineDraft,
): ImportFormErrors => {
  const errors: ImportFormErrors = {};
  if (!form.name.trim()) errors.name = '请填写项目名称';
  if (!form.domain) errors.domain = '请选择专业领域';
  if (!form.department) errors.department = '请选择所属部门';
  if (!baseline.objective.trim()) errors.objective = '请填写研发目标与产品用途';
  if (!baseline.stage) errors.stage = '请选择当前阶段';
  if (!baseline.completedWork.trim()) errors.completedWork = '请填写已完成工作';
  if (!baseline.nextPlan.trim()) errors.nextPlan = '请填写后续研发计划';
  return errors;
};

const ProjectImportPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ImportFormState>(INITIAL_FORM);
  const [baseline, setBaseline] = useState<BaselineDraft>(EMPTY_BASELINE);
  const [errors, setErrors] = useState<ImportFormErrors>({});

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: fetchSettings,
    retry: false,
  });
  const launchDate = settingsQuery.data?.launchDate ?? null;
  const today = dayjs().format('YYYY-MM-DD');

  const clearErrors = (keys: string[]) => {
    setErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next: ImportFormErrors = { ...prev };
      keys.forEach((key) => {
        delete next[key as ImportFieldKey];
      });
      return next;
    });
  };

  const updateForm = (patch: Partial<ImportFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    clearErrors(Object.keys(patch));
  };

  const updateBaseline = (patch: Partial<BaselineDraft>) => {
    setBaseline((prev) => ({ ...prev, ...patch }));
    clearErrors(Object.keys(patch));
  };

  const mutation = useMutation({
    mutationFn: (body: ImportProjectRequest) => importProject(body),
    retry: false,
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('基线已保存，可从当前阶段继续记录');
      navigate(`/projects/${project.id}?tab=files`);
    },
  });

  const serverError = mutation.isError
    ? getApiErrorMessage(mutation.error, '保存失败，请稍后重试')
    : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;

    const nextErrors = validate(form, baseline);
    setErrors(nextErrors);
    const firstKey = ERROR_ORDER.find((key) => nextErrors[key]);
    if (firstKey) {
      window.requestAnimationFrame(() => {
        document
          .getElementById(FIELD_IDS[firstKey])
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    const domain: ProjectDomain = form.domain === '' ? 'other' : form.domain;
    const stage = baseline.stage;
    if (stage === '') return;

    mutation.mutate({
      name: form.name.trim(),
      code: trimmed(form.code),
      domain,
      department: form.department,
      ownerId: form.ownerId,
      actualStart: form.actualStartUnknown ? undefined : trimmed(form.actualStart),
      actualStartUnknown: form.actualStartUnknown,
      objective: baseline.objective.trim(),
      targetMetrics: trimmed(baseline.targetMetrics),
      stage,
      completedWork: baseline.completedWork.trim(),
      nextPlan: baseline.nextPlan.trim(),
      solution: trimmed(baseline.solution),
      results: trimmed(baseline.results),
      reports: trimmed(baseline.reports),
      unresolved: trimmed(baseline.unresolved),
      note: trimmed(baseline.note),
    });
  };

  const stageHint =
    baseline.stage === '' ? '当前阶段' : PROJECT_STAGE_LABELS[baseline.stage];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="HIS-01 ~ HIS-09 / PRJ-09"
        title="在研项目导入与接续"
        description="以正式上线日期为界，仅收录上线时仍在研发的项目；上线前已完成的项目无需导入。"
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/projects">
              <ArrowLeft className="size-4" />
              返回项目中心
            </Link>
          </Button>
        }
      />

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>保存失败</AlertTitle>
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        <SectionCard
          eyebrow="HIS-01"
          title="项目识别"
          description="确定项目身份与归属，编号留空时由系统按 RD-年份-序号生成。"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldBlock
              id={FIELD_IDS.name}
              label="项目名称"
              htmlFor="import-name"
              required
              error={errors.name}
            >
              <Input
                id="import-name"
                value={form.name}
                aria-invalid={Boolean(errors.name)}
                placeholder="如 高温烟气管道防腐涂层中试"
                onChange={(event) => updateForm({ name: event.target.value })}
              />
            </FieldBlock>

            <FieldBlock label="项目编号" htmlFor="import-code" hint="留空自动生成">
              <Input
                id="import-code"
                value={form.code}
                placeholder="留空自动生成 RD-年份-序号"
                onChange={(event) => updateForm({ code: event.target.value })}
              />
            </FieldBlock>

            <FieldBlock
              id={FIELD_IDS.domain}
              label="专业领域"
              htmlFor="import-domain"
              required
              error={errors.domain}
            >
              <Select
                value={form.domain}
                onValueChange={(next) => {
                  if (isProjectDomain(next)) updateForm({ domain: next });
                }}
              >
                <SelectTrigger
                  id="import-domain"
                  className="w-full"
                  aria-invalid={Boolean(errors.domain)}
                >
                  <SelectValue placeholder="选择专业领域" />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_DOMAINS.map((domain) => (
                    <SelectItem key={domain} value={domain}>
                      {PROJECT_DOMAIN_LABELS[domain]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>

            <FieldBlock
              id={FIELD_IDS.department}
              label="所属部门"
              htmlFor="import-department"
              required
              error={errors.department}
            >
              <Select
                value={form.department}
                onValueChange={(next) => updateForm({ department: next })}
              >
                <SelectTrigger
                  id="import-department"
                  className="w-full"
                  aria-invalid={Boolean(errors.department)}
                >
                  <SelectValue placeholder="选择所属部门" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((department) => (
                    <SelectItem key={department} value={department}>
                      {department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>

            <FieldBlock
              id={FIELD_IDS.ownerId}
              label="负责人"
              error={errors.ownerId}
              hint="留空默认为当前用户，可另选其他同事"
            >
              <AppUserSelect
                value={form.ownerId}
                onChange={(next) => updateForm({ ownerId: next })}
                placeholder="搜索并选择负责人"
              />
            </FieldBlock>

            <FieldBlock label="实际开始时间" htmlFor="import-actual-start">
              <div className="space-y-1.5">
                <Input
                  id="import-actual-start"
                  value={form.actualStart}
                  disabled={form.actualStartUnknown}
                  placeholder="如 2025-06 或 2025-06-15"
                  onChange={(event) => updateForm({ actualStart: event.target.value })}
                />
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="import-actual-start-unknown"
                    checked={form.actualStartUnknown}
                    onCheckedChange={(checked) =>
                      updateForm({ actualStartUnknown: checked === true })
                    }
                  />
                  <Label
                    htmlFor="import-actual-start-unknown"
                    className="text-[12px] font-normal text-muted-foreground"
                  >
                    不详
                  </Label>
                </div>
              </div>
            </FieldBlock>

            <FieldBlock label="导入日期">
              <div className="tnum flex h-9 items-center rounded-md border border-border bg-muted/50 px-3 text-[12px] text-muted-foreground">
                {today}
              </div>
            </FieldBlock>

            <FieldBlock label="正式上线日期">
              {settingsQuery.isLoading ? (
                <Skeleton className="h-9 w-full" />
              ) : (
                <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
                  {launchDate ? (
                    <>
                      系统配置的正式上线日期为{' '}
                      <span className="tnum text-foreground">{launchDate}</span>
                      ，该日期前已完成的项目无需导入。
                    </>
                  ) : (
                    '系统尚未配置正式上线日期，请以实际上线时间为界判断项目是否需要导入。'
                  )}
                </div>
              )}
            </FieldBlock>
          </div>
        </SectionCard>

        <ImportBaselineSection
          value={baseline}
          onChange={updateBaseline}
          errors={errors}
        />

        <SectionCard title="最小补录要求" description="历史明细可缺失，不影响接续记录。">
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {REQUIRED_CHECKLIST.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] leading-5 text-muted-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              以上 7 项为导入时必须补齐的基线信息。历史实验记录、报告原文或附件缺失时可如实说明，
              保存后项目将进入「{stageHint}」阶段，从当前状态继续记录进度与资料。
            </p>
          </div>
        </SectionCard>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3 shadow-sm">
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            保存后进入「{stageHint}」阶段，下一步可上传历史附件。
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" asChild>
              <Link to="/projects">取消</Link>
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  保存中…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  保存基线并进入项目
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ProjectImportPage;
