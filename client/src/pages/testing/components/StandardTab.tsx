import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { BookOpen, ExternalLink, Lock, Pencil, Plus, Search, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import {
  STANDARD_STATUS_LABELS,
  STANDARD_STATUSES,
  type CreateStandardRequest,
  type ProjectRecord,
  type StandardRecord,
  type StandardStatus,
} from '@shared/api.interface';
import { createStandard, fetchStandards, updateStandard } from '@client/src/api/quality';
import { fetchProjects } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import { StatusPill, type Tone } from '@client/src/components/common/StatusPill';
import FieldList from '@client/src/components/common/FieldList';
import DateField from '@client/src/components/common/DateField';
import EmptyState from '@client/src/components/common/EmptyState';
import {
  ALL_VALUE,
  ErrorState,
  FilterSelect,
  FormField,
  PAGE_SIZE,
  Pager,
  TableSkeleton,
  formatDate,
  optionalText,
  toStandardStatus,
  useDebounced,
} from './shared';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

interface StandardTabProps {
  projectId: string | null;
}

interface StandardFormState {
  code: string;
  name: string;
  version: string;
  scope: string;
  status: StandardStatus;
  methods: string;
  sourceUrl: string;
  projectIds: string[];
  changeNote: string;
  effectiveAt: string;
  expireAt: string;
}

const EMPTY_FORM: StandardFormState = {
  code: '',
  name: '',
  version: '',
  scope: '',
  status: 'valid',
  methods: '',
  sourceUrl: '',
  projectIds: [],
  changeNote: '',
  effectiveAt: '',
  expireAt: '',
};

const COLUMN_COUNT = 8;
const EXPIRING_DAYS = 30;

const STATUS_OPTIONS = STANDARD_STATUSES.map((value: StandardStatus) => ({
  value,
  label: STANDARD_STATUS_LABELS[value],
}));

const standardTone = (status: StandardStatus): Tone => {
  if (status === 'valid') return 'success';
  if (status === 'expiring') return 'warning';
  if (status === 'expired') return 'danger';
  return 'neutral';
};

const daysUntil = (date: string | null): number | null => {
  if (!date) return null;
  return dayjs(date.slice(0, 10)).startOf('day').diff(dayjs().startOf('day'), 'day');
};

const StandardTab = ({ projectId }: StandardTabProps) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const keyword = useDebounced(keywordInput);
  const [status, setStatus] = useState<string>(ALL_VALUE);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StandardRecord | null>(null);
  const [form, setForm] = useState<StandardFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [detail, setDetail] = useState<StandardRecord | null>(null);

  useEffect(() => {
    setPage(1);
  }, [keyword, status]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['standards', keyword, status, page],
    queryFn: () =>
      fetchStandards({
        keyword: keyword || undefined,
        status: status === ALL_VALUE ? undefined : status,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const { data: alertData } = useQuery({
    queryKey: ['standards', 'alerts'],
    queryFn: async () => {
      const [expiring, expired] = await Promise.all([
        fetchStandards({ status: 'expiring', page: 1, pageSize: 5 }),
        fetchStandards({ status: 'expired', page: 1, pageSize: 1 }),
      ]);
      return {
        expiringTotal: expiring.total,
        expiredTotal: expired.total,
        first: expiring.items[0] ?? null,
      };
    },
    staleTime: 30_000,
  });

  const { data: projectData } = useQuery({
    queryKey: ['projects', 'picker'],
    queryFn: () => fetchProjects({ page: 1, pageSize: 100 }),
    staleTime: 60_000,
  });

  const projects: ProjectRecord[] = useMemo(() => projectData?.items ?? [], [projectData]);
  const records: StandardRecord[] = data?.items ?? [];

  const projectNameOf = (id: string): string =>
    projects.find((project: ProjectRecord) => project.id === id)?.name ?? id;

  const saveMutation = useMutation({
    mutationFn: () => {
      const body: CreateStandardRequest = {
        code: form.code.trim(),
        name: form.name.trim(),
        version: optionalText(form.version),
        scope: optionalText(form.scope),
        status: form.status,
        methods: optionalText(form.methods),
        sourceUrl: optionalText(form.sourceUrl),
        projectIds: form.projectIds,
        changeNote: optionalText(form.changeNote),
        effectiveAt: form.effectiveAt === '' ? null : form.effectiveAt,
        expireAt: form.expireAt === '' ? null : form.expireAt,
      };
      return editing ? updateStandard(editing.id, body) : createStandard(body);
    },
    retry: false,
    onSuccess: async (record: StandardRecord) => {
      toast.success(editing ? `标准 ${record.code} 已更新` : `标准 ${record.code} 已登记`);
      setFormOpen(false);
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ['standards'] });
    },
    onError: (error: unknown) => {
      setFormError(getApiErrorMessage(error, '保存失败，请稍后重试'));
      toast.error(getApiErrorMessage(error, '保存失败'));
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, projectIds: projectId ? [projectId] : [] });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (record: StandardRecord) => {
    setEditing(record);
    setForm({
      code: record.code,
      name: record.name,
      version: record.version ?? '',
      scope: record.scope ?? '',
      status: record.status,
      methods: record.methods ?? '',
      sourceUrl: record.sourceUrl ?? '',
      projectIds: record.projectIds,
      changeNote: record.changeNote ?? '',
      effectiveAt: record.effectiveAt ?? '',
      expireAt: record.expireAt ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submit = () => {
    if (form.code.trim() === '' || form.name.trim() === '') {
      setFormError('标准编号与名称必填');
      return;
    }
    setFormError(null);
    saveMutation.mutate();
  };

  const updateForm = (patch: Partial<StandardFormState>) =>
    setForm((prev: StandardFormState) => ({ ...prev, ...patch }));

  const toggleProject = (id: string) => {
    setForm((prev: StandardFormState) => ({
      ...prev,
      projectIds: prev.projectIds.includes(id)
        ? prev.projectIds.filter((item: string) => item !== id)
        : [...prev.projectIds, id],
    }));
  };

  const alertTotal = (alertData?.expiringTotal ?? 0) + (alertData?.expiredTotal ?? 0);

  return (
    <div className="space-y-3">
      {alertTotal > 0 ? (
        <div className="flex flex-wrap items-start gap-2.5 rounded-md border border-status-warning/40 border-l-2 border-l-highlight bg-status-warning/10 px-3.5 py-3">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-status-warning" />
          <div className="min-w-0 space-y-0.5 text-[12px] leading-relaxed text-foreground">
            <div className="font-medium">
              标准到期提醒：{alertData?.expiringTotal ?? 0} 项即将到期、
              {alertData?.expiredTotal ?? 0} 项已失效
            </div>
            {alertData?.first ? (
              <div className="text-muted-foreground">
                最近到期：
                <span className="tnum mx-1">{alertData.first.code}</span>
                {alertData.first.name}
                <span className="tnum ml-1">（{formatDate(alertData.first.expireAt)}）</span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              placeholder="编号 / 名称 / 适用范围"
              aria-label="按编号、名称或适用范围搜索标准"
              className="h-8 w-[220px] pl-8 text-[13px]"
            />
          </div>
          <FilterSelect
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS}
            placeholder="全部状态"
            ariaLabel="按有效状态筛选标准"
          />
          {projectId ? (
            <span className="text-[11px] text-muted-foreground">
              标准资料库为全局库，不受项目筛选限制；可用「关联项目」字段判断适用范围。
            </span>
          ) : null}
        </div>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="size-3.5" />
          新增标准
        </Button>
      </div>

      <div className="rounded-md border border-border bg-card">
        {isError ? (
          <div className="p-4">
            <ErrorState onRetry={() => void refetch()} />
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60">
                  <TableHead className="px-3 text-[12px]">标准编号</TableHead>
                  <TableHead className="px-3 text-[12px]">名称</TableHead>
                  <TableHead className="px-3 text-[12px]">版本</TableHead>
                  <TableHead className="px-3 text-[12px]">适用范围</TableHead>
                  <TableHead className="px-3 text-[12px]">有效状态</TableHead>
                  <TableHead className="px-3 text-[12px]">有效期至</TableHead>
                  <TableHead className="px-3 text-[12px]">来源链接</TableHead>
                  <TableHead className="px-3 text-right text-[12px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? <TableSkeleton cols={COLUMN_COUNT} /> : null}
                {!isLoading
                  ? records.map((record: StandardRecord) => {
                      const remaining = daysUntil(record.expireAt);
                      const soon =
                        record.status === 'expiring' ||
                        (remaining !== null &&
                          remaining >= 0 &&
                          remaining <= EXPIRING_DAYS &&
                          record.status !== 'expired');
                      return (
                        <TableRow key={record.id}>
                          <TableCell
                            className={`px-3 py-2.5 ${
                              soon ? 'border-l-2 border-l-highlight' : ''
                            }`}
                          >
                            <span className="doc-code">{record.code}</span>
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate px-3 py-2.5 text-[13px]">
                            {record.name}
                          </TableCell>
                          <TableCell className="tnum px-3 py-2.5 text-[12px]">
                            {record.version ?? '—'}
                          </TableCell>
                          <TableCell className="max-w-[180px] truncate px-3 py-2.5 text-[13px]">
                            {record.scope ?? '—'}
                          </TableCell>
                          <TableCell className="px-3 py-2.5">
                            <StatusPill tone={standardTone(record.status)}>
                              {STANDARD_STATUS_LABELS[record.status]}
                            </StatusPill>
                          </TableCell>
                          <TableCell className="tnum px-3 py-2.5 text-[12px]">
                            <div className="flex items-center gap-1.5">
                              {formatDate(record.expireAt)}
                              {soon ? (
                                <span className="rounded-sm border border-highlight/40 bg-highlight/10 px-1.5 py-0.5 text-[10px] text-highlight">
                                  即将到期
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="px-3 py-2.5">
                            {record.sourceUrl ? (
                              <UniversalLink
                                to={record.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[12px] text-primary underline-offset-2 hover:underline"
                              >
                                打开来源
                                <ExternalLink className="size-3" />
                              </UniversalLink>
                            ) : (
                              <span className="text-[12px] text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-[12px]"
                                onClick={() => setDetail(record)}
                              >
                                详情
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-[12px]"
                                onClick={() => openEdit(record)}
                              >
                                <Pencil className="size-3.5" />
                                编辑
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  : null}
              </TableBody>
            </Table>
            {!isLoading && records.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={BookOpen}
                  title="标准资料库暂无记录"
                  description="集中登记产品标准、检测方法标准与客户技术规范，标注有效状态与有效期，验证与检测记录可直接引用（VAL-02）。"
                  action={
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-3.5" />
                      登记标准
                    </Button>
                  }
                />
              </div>
            ) : null}
            {!isLoading && records.length > 0 ? (
              <Pager
                page={data?.page ?? page}
                pageSize={data?.pageSize ?? PAGE_SIZE}
                total={data?.total ?? 0}
                onChange={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? '编辑标准' : '新增标准'}</DialogTitle>
            <DialogDescription>
              登记标准编号、版本与有效期；到期前 30 天将在列表中标出即将到期。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="标准编号" required>
              <Input
                value={form.code}
                onChange={(event) => updateForm({ code: event.target.value })}
                placeholder="如 GB/T 5210-2006"
                aria-label="标准编号"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="名称" required>
              <Input
                value={form.name}
                onChange={(event) => updateForm({ name: event.target.value })}
                placeholder="标准全称"
                aria-label="标准名称"
                className="h-9"
              />
            </FormField>
            <FormField label="版本">
              <Input
                value={form.version}
                onChange={(event) => updateForm({ version: event.target.value })}
                placeholder="如 2006 版 / V2"
                aria-label="版本"
                className="h-9"
              />
            </FormField>
            <FormField label="有效状态">
              <Select
                value={form.status}
                onValueChange={(value: string) => updateForm({ status: toStandardStatus(value) })}
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="选择状态" />
                </SelectTrigger>
                <SelectContent>
                  {STANDARD_STATUSES.map((value: StandardStatus) => (
                    <SelectItem key={value} value={value}>
                      {STANDARD_STATUS_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="适用范围" className="sm:col-span-2">
              <Textarea
                value={form.scope}
                onChange={(event) => updateForm({ scope: event.target.value })}
                rows={2}
                placeholder="适用的产品、涂层体系或工程场景"
                aria-label="适用范围"
              />
            </FormField>
            <FormField label="相关测试方法" className="sm:col-span-2">
              <Textarea
                value={form.methods}
                onChange={(event) => updateForm({ methods: event.target.value })}
                rows={2}
                placeholder="引用的检测方法条款"
                aria-label="相关测试方法"
              />
            </FormField>
            <FormField label="来源链接" className="sm:col-span-2">
              <Input
                value={form.sourceUrl}
                onChange={(event) => updateForm({ sourceUrl: event.target.value })}
                placeholder="https://"
                aria-label="来源链接"
                className="h-9"
              />
            </FormField>
            <FormField label="生效日期">
              <DateField
                value={form.effectiveAt === '' ? null : form.effectiveAt}
                onChange={(value) => updateForm({ effectiveAt: value ?? '' })}
              />
            </FormField>
            <FormField label="失效日期" hint="失效日期前 30 天自动提示即将到期">
              <DateField
                value={form.expireAt === '' ? null : form.expireAt}
                onChange={(value) => updateForm({ expireAt: value ?? '' })}
              />
            </FormField>
            <FormField label="关联项目" className="sm:col-span-2">
              {projects.length === 0 ? (
                <div className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-4 text-[12px] text-muted-foreground">
                  <Lock className="size-3.5" />
                  暂无可选项目，请先建立项目档案
                </div>
              ) : (
                <div className="grid max-h-40 gap-1.5 overflow-y-auto rounded-md border border-border bg-card p-2.5 sm:grid-cols-2">
                  {projects.map((project: ProjectRecord) => (
                    <label
                      key={project.id}
                      className="flex cursor-pointer items-start gap-2 rounded-sm px-1.5 py-1.5 text-[12px] hover:bg-muted"
                    >
                      <Checkbox
                        checked={form.projectIds.includes(project.id)}
                        onCheckedChange={() => toggleProject(project.id)}
                        aria-label={`关联项目 ${project.name}`}
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="tnum mr-1 text-[11px] text-muted-foreground">
                          {project.code}
                        </span>
                        <span className="break-words">{project.name}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </FormField>
            <FormField label="变更记录" className="sm:col-span-2">
              <Textarea
                value={form.changeNote}
                onChange={(event) => updateForm({ changeNote: event.target.value })}
                rows={2}
                placeholder="版本更新、勘误或被替代的说明"
                aria-label="变更记录"
              />
            </FormField>
          </div>
          {formError ? (
            <p className="rounded-md border border-status-overdue/30 bg-status-overdue/10 px-3 py-2 text-[12px] text-status-overdue">
              {formError}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              取消
            </Button>
            <Button type="button" onClick={submit} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? '保存中…' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={detail !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="tnum text-[16px]">{detail.code}</span>
                  <StatusPill tone={standardTone(detail.status)}>
                    {STANDARD_STATUS_LABELS[detail.status]}
                  </StatusPill>
                </DialogTitle>
                <DialogDescription>{detail.name}</DialogDescription>
              </DialogHeader>
              <FieldList
                items={[
                  { label: '版本', value: detail.version },
                  { label: '适用范围', value: detail.scope },
                  { label: '生效日期', value: formatDate(detail.effectiveAt), mono: true },
                  { label: '失效日期', value: formatDate(detail.expireAt), mono: true },
                  { label: '相关测试方法', value: detail.methods, span: 2 },
                  { label: '变更记录', value: detail.changeNote, span: 2 },
                  {
                    label: '关联项目',
                    value:
                      detail.projectIds.length === 0
                        ? '—'
                        : detail.projectIds
                            .map((id: string) => projectNameOf(id))
                            .join('、'),
                    span: 2,
                  },
                  {
                    label: '来源链接',
                    value: detail.sourceUrl ? (
                      <UniversalLink
                        to={detail.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-primary underline-offset-2 hover:underline"
                      >
                        {detail.sourceUrl}
                      </UniversalLink>
                    ) : null,
                    span: 2,
                  },
                ]}
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StandardTab;
