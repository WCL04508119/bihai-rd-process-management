import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import {
  DEPARTMENTS,
  PROJECT_DOMAINS,
  PROJECT_DOMAIN_LABELS,
  isProjectDomain,
  type CreateProjectRequest,
  type CreateRequirementRequest,
  type ProjectDomain,
} from '@shared/api.interface';
import { createProject } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import DateField from '@client/src/components/common/DateField';
import { AppUserMultiSelect, AppUserSelect } from '@client/src/components/common/AppUserSelect';
import { Alert, AlertDescription, AlertTitle } from '@client/src/components/ui/alert';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import FieldBlock from '@client/src/pages/projects/forms/FieldBlock';
import RequirementSection, {
  EMPTY_REQUIREMENT,
  type RequirementDraft,
} from '@client/src/pages/projects/forms/RequirementSection';

interface CreateFormState {
  name: string;
  domain: ProjectDomain | '';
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
  tagsInput: string;
}

const INITIAL_FORM: CreateFormState = {
  name: '',
  domain: '',
  department: '',
  product: '',
  ownerId: null,
  memberIds: [],
  background: '',
  objective: '',
  targetMetrics: '',
  expectedOutput: '',
  technicalRoute: '',
  planStart: null,
  planEnd: null,
  tagsInput: '',
};

const CREATE_FIELD_IDS = {
  name: 'create-field-name',
  domain: 'create-field-domain',
  department: 'create-field-department',
  ownerId: 'create-field-owner',
  objective: 'create-field-objective',
  planEnd: 'create-field-plan-end',
} as const;

type CreateFieldKey = keyof typeof CREATE_FIELD_IDS;
type CreateFormErrors = Partial<Record<CreateFieldKey, string>>;

const ERROR_ORDER: CreateFieldKey[] = [
  'name',
  'domain',
  'department',
  'ownerId',
  'objective',
  'planEnd',
];

const PROJECT_FACTS = [
  {
    title: '编号自动生成',
    description: '保存后由系统按「RD-年份-序号」生成项目编号，无需手工填写。',
  },
  {
    title: '提交即保存',
    description: '提交后立即写入项目档案，可在项目中心检索到该项目。',
  },
  {
    title: '后续补录',
    description: '进度、实验记录与资料附件在项目详情中按阶段继续补录。',
  },
];

const trimmed = (value: string): string | undefined => {
  const next = value.trim();
  return next.length > 0 ? next : undefined;
};

const validate = (form: CreateFormState): CreateFormErrors => {
  const errors: CreateFormErrors = {};
  if (!form.name.trim()) errors.name = '请填写项目名称';
  if (!form.domain) errors.domain = '请选择专业领域';
  if (!form.department) errors.department = '请选择所属部门';
  if (!form.objective.trim()) errors.objective = '请填写研发目标';
  if (
    form.planStart &&
    form.planEnd &&
    dayjs(form.planEnd).isBefore(dayjs(form.planStart), 'day')
  ) {
    errors.planEnd = '计划结束日期不得早于计划开始日期';
  }
  return errors;
};

const ProjectCreatePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CreateFormState>(INITIAL_FORM);
  const [requirement, setRequirement] = useState<RequirementDraft>(EMPTY_REQUIREMENT);
  const [errors, setErrors] = useState<CreateFormErrors>({});

  const updateForm = (patch: Partial<CreateFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const keys = Object.keys(prev);
      if (keys.length === 0) return prev;
      const next: CreateFormErrors = { ...prev };
      (Object.keys(patch) as string[]).forEach((key) => {
        delete next[key as CreateFieldKey];
      });
      return next;
    });
  };

  const updateRequirement = (patch: Partial<RequirementDraft>) => {
    setRequirement((prev) => ({ ...prev, ...patch }));
  };

  const mutation = useMutation({
    mutationFn: (body: CreateProjectRequest) => createProject(body),
    retry: false,
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success(`立项已保存：${project.code}`);
      navigate(`/projects/${project.id}`);
    },
  });

  const serverError = mutation.isError
    ? getApiErrorMessage(mutation.error, '保存失败，请稍后重试')
    : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;

    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstKey = ERROR_ORDER.find((key) => nextErrors[key]);
    if (firstKey) {
      window.requestAnimationFrame(() => {
        document
          .getElementById(CREATE_FIELD_IDS[firstKey])
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    const domain: ProjectDomain = form.domain === '' ? 'other' : form.domain;
    const tags = form.tagsInput
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    const requirementBody: CreateRequirementRequest | null = requirement.enabled
      ? {
          title: requirement.title.trim() || form.name.trim(),
          background: trimmed(requirement.background),
          customerNeed: trimmed(requirement.customerNeed),
          targetProduct: trimmed(requirement.targetProduct),
          proposerId: requirement.proposerId,
          source: trimmed(requirement.source),
          note: trimmed(requirement.note),
        }
      : null;

    mutation.mutate({
      name: form.name.trim(),
      domain,
      department: form.department,
      product: trimmed(form.product),
      ownerId: form.ownerId,
      memberIds: form.memberIds,
      background: trimmed(form.background),
      objective: form.objective.trim(),
      targetMetrics: trimmed(form.targetMetrics),
      expectedOutput: trimmed(form.expectedOutput),
      technicalRoute: trimmed(form.technicalRoute),
      tags,
      planStart: form.planStart ?? null,
      planEnd: form.planEnd ?? null,
      requirement: requirementBody,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PRJ-01 / PRJ-02"
        title="新立项登记"
        description="登记研发需求与立项信息，提交后即建立可追溯的项目档案。"
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/projects">
              <ArrowLeft className="size-4" />
              返回项目中心
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <form className="space-y-4 lg:col-span-2" onSubmit={handleSubmit} noValidate>
          {serverError ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>提交失败</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <RequirementSection value={requirement} onChange={updateRequirement} />

          <SectionCard
            eyebrow="Section B"
            title="立项信息"
            description="带 * 的字段为必填项；编号由系统生成。"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldBlock
                id={CREATE_FIELD_IDS.name}
                label="项目名称"
                htmlFor="create-name"
                required
                error={errors.name}
              >
                <Input
                  id="create-name"
                  value={form.name}
                  aria-invalid={Boolean(errors.name)}
                  placeholder="如 深海管道耐蚀涂层体系开发"
                  onChange={(event) => updateForm({ name: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock
                id={CREATE_FIELD_IDS.domain}
                label="专业领域"
                htmlFor="create-domain"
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
                    id="create-domain"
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
                id={CREATE_FIELD_IDS.department}
                label="所属部门"
                htmlFor="create-department"
                required
                error={errors.department}
              >
                <Select
                  value={form.department}
                  onValueChange={(next) => updateForm({ department: next })}
                >
                  <SelectTrigger
                    id="create-department"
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

              <FieldBlock label="目标产品" htmlFor="create-product">
                <Input
                  id="create-product"
                  value={form.product}
                  placeholder="如 环氧富锌底漆"
                  onChange={(event) => updateForm({ product: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock
                id={CREATE_FIELD_IDS.ownerId}
                label="项目负责人"
                error={errors.ownerId}
                hint="留空默认为当前用户，可另选其他同事"
              >
                <AppUserSelect
                  value={form.ownerId}
                  onChange={(next) => updateForm({ ownerId: next })}
                  placeholder="搜索并选择项目负责人"
                />
              </FieldBlock>

              <FieldBlock label="项目成员" hint="可多选，后续可在项目详情中调整">
                <AppUserMultiSelect
                  value={form.memberIds}
                  onChange={(next) => updateForm({ memberIds: next })}
                  placeholder="搜索并添加项目成员"
                />
              </FieldBlock>

              <FieldBlock label="研发背景" htmlFor="create-background" className="sm:col-span-2">
                <Textarea
                  id="create-background"
                  className="min-h-20"
                  value={form.background}
                  placeholder="立项背景、现有技术不足与市场需求"
                  onChange={(event) => updateForm({ background: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock
                id={CREATE_FIELD_IDS.objective}
                label="研发目标"
                htmlFor="create-objective"
                required
                error={errors.objective}
                className="sm:col-span-2"
              >
                <Textarea
                  id="create-objective"
                  className="min-h-20"
                  aria-invalid={Boolean(errors.objective)}
                  value={form.objective}
                  placeholder="项目要达成的技术目标与验收口径"
                  onChange={(event) => updateForm({ objective: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock
                label="目标及指标"
                htmlFor="create-metrics"
                hint="填写可量化的性能指标与判定标准"
                className="sm:col-span-2"
              >
                <Textarea
                  id="create-metrics"
                  className="min-h-20"
                  value={form.targetMetrics}
                  placeholder="如 耐盐雾 1000h 无起泡、附着力 ≥ 5MPa"
                  onChange={(event) => updateForm({ targetMetrics: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock label="预期成果" htmlFor="create-output" className="sm:col-span-2">
                <Textarea
                  id="create-output"
                  className="min-h-16"
                  value={form.expectedOutput}
                  placeholder="配方、工艺文件、检测报告、专利等成果形态"
                  onChange={(event) => updateForm({ expectedOutput: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock label="技术路线" htmlFor="create-route" className="sm:col-span-2">
                <Textarea
                  id="create-route"
                  className="min-h-16"
                  value={form.technicalRoute}
                  placeholder="拟采用的体系、实验步骤与验证路径"
                  onChange={(event) => updateForm({ technicalRoute: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock label="计划开始日期">
                <DateField
                  value={form.planStart}
                  onChange={(next) => updateForm({ planStart: next })}
                  placeholder="选择计划开始日期"
                />
              </FieldBlock>

              <FieldBlock
                id={CREATE_FIELD_IDS.planEnd}
                label="计划结束日期"
                error={errors.planEnd}
              >
                <DateField
                  value={form.planEnd}
                  onChange={(next) => updateForm({ planEnd: next })}
                  placeholder="选择计划结束日期"
                />
              </FieldBlock>

              <FieldBlock
                label="标签"
                htmlFor="create-tags"
                hint="以逗号分隔，如：阻燃,高固含"
                className="sm:col-span-2"
              >
                <Input
                  id="create-tags"
                  value={form.tagsInput}
                  placeholder="阻燃,高固含,深海"
                  onChange={(event) => updateForm({ tagsInput: event.target.value })}
                />
              </FieldBlock>

              <FieldBlock
                label="项目编号"
                hint="保存后自动生成 RD-年份-序号"
                className="sm:col-span-2"
              >
                <div className="doc-code flex h-9 items-center rounded-md border border-border bg-muted/50 px-3 text-[12px] text-muted-foreground">
                  保存后自动生成 RD-年份-序号
                </div>
              </FieldBlock>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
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
                    <Save className="size-4" />
                    保存立项
                  </>
                )}
              </Button>
            </div>
          </SectionCard>
        </form>

        <aside className="space-y-4 lg:col-span-1">
          <SectionCard
            className="lg:sticky lg:top-4"
            title="提交后会怎样"
            description="三条事实说明，便于安排后续记录。"
          >
            <ul className="space-y-3">
              {PROJECT_FACTS.map((fact) => (
                <li key={fact.title} className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-status-done" />
                  <div className="space-y-0.5">
                    <div className="text-[13px] text-foreground">{fact.title}</div>
                    <p className="text-[12px] leading-relaxed text-muted-foreground">
                      {fact.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
};

export default ProjectCreatePage;
