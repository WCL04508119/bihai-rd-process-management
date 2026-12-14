import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { ApplicationRecord, CreateApplicationRequest } from '@shared/api.interface';
import {
  createApplication,
  fetchApplications,
  updateApplication,
} from '@client/src/api/quality';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import { StatusPill } from '@client/src/components/common/StatusPill';
import FieldList from '@client/src/components/common/FieldList';
import FileManager from '@client/src/components/common/FileManager';
import DateField from '@client/src/components/common/DateField';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import EmptyState from '@client/src/components/common/EmptyState';
import {
  ErrorState,
  FormField,
  PAGE_SIZE,
  Pager,
  TableSkeleton,
  formatDate,
  formatDateTime,
  optionalText,
  useDebounced,
} from './shared';

interface ApplicationTabProps {
  projectId: string | null;
}

interface ApplicationFormState {
  projectId: string;
  customer: string;
  site: string;
  product: string;
  sampleCode: string;
  solutionVersion: string;
  conditions: string;
  appliedAt: string;
  method: string;
  handlerName: string;
  followUpAt: string;
  evidenceNote: string;
  customerFeedback: string;
  effectTracking: string;
  isCase: boolean;
  caseSummary: string;
}

const EMPTY_FORM: ApplicationFormState = {
  projectId: '',
  customer: '',
  site: '',
  product: '',
  sampleCode: '',
  solutionVersion: '',
  conditions: '',
  appliedAt: '',
  method: '',
  handlerName: '',
  followUpAt: '',
  evidenceNote: '',
  customerFeedback: '',
  effectTracking: '',
  isCase: false,
  caseSummary: '',
};

const COLUMN_COUNT = 12;

const ApplicationTab = ({ projectId }: ApplicationTabProps) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const keyword = useDebounced(keywordInput);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ApplicationRecord | null>(null);
  const [form, setForm] = useState<ApplicationFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApplicationRecord | null>(null);

  useEffect(() => {
    setPage(1);
  }, [keyword, projectId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['applications', projectId ?? '', keyword, page],
    queryFn: () =>
      fetchApplications({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const records: ApplicationRecord[] = data?.items ?? [];

  const trackingLines: string[] = useMemo(() => {
    if (!detail?.effectTracking) return [];
    return detail.effectTracking
      .split(/\r?\n/)
      .map((line: string) => line.trim())
      .filter((line: string) => line !== '');
  }, [detail]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const body: CreateApplicationRequest = {
        projectId: form.projectId,
        customer: form.customer.trim(),
        site: optionalText(form.site),
        product: optionalText(form.product),
        sampleCode: optionalText(form.sampleCode),
        solutionVersion: optionalText(form.solutionVersion),
        conditions: optionalText(form.conditions),
        appliedAt: form.appliedAt,
        method: optionalText(form.method),
        handlerName: optionalText(form.handlerName),
        followUpAt: form.followUpAt === '' ? null : form.followUpAt,
        evidenceNote: optionalText(form.evidenceNote),
        customerFeedback: optionalText(form.customerFeedback),
        effectTracking: optionalText(form.effectTracking),
        isCase: form.isCase,
        caseSummary: form.isCase ? optionalText(form.caseSummary) : undefined,
      };
      return editing ? updateApplication(editing.id, body) : createApplication(body);
    },
    retry: false,
    onSuccess: async (record: ApplicationRecord) => {
      toast.success(editing ? `应用记录 ${record.code} 已更新` : `应用记录 ${record.code} 已创建`);
      setFormOpen(false);
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (error: unknown) => {
      setFormError(getApiErrorMessage(error, '保存失败，请稍后重试'));
      toast.error(getApiErrorMessage(error, '保存失败'));
    },
  });

  const updateForm = (patch: Partial<ApplicationFormState>) =>
    setForm((prev: ApplicationFormState) => ({ ...prev, ...patch }));

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, projectId: projectId ?? '' });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (record: ApplicationRecord) => {
    setEditing(record);
    setForm({
      projectId: record.projectId,
      customer: record.customer,
      site: record.site ?? '',
      product: record.product ?? '',
      sampleCode: record.sampleCode ?? '',
      solutionVersion: record.solutionVersion ?? '',
      conditions: record.conditions ?? '',
      appliedAt: record.appliedAt,
      method: record.method ?? '',
      handlerName: record.handlerName ?? '',
      followUpAt: record.followUpAt ?? '',
      evidenceNote: record.evidenceNote ?? '',
      customerFeedback: record.customerFeedback ?? '',
      effectTracking: record.effectTracking ?? '',
      isCase: record.isCase,
      caseSummary: record.caseSummary ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submit = () => {
    if (form.projectId === '' || form.customer.trim() === '' || form.appliedAt === '') {
      setFormError('请选择所属项目，填写客户/项目与应用日期');
      return;
    }
    if (form.isCase && form.caseSummary.trim() === '') {
      setFormError('标记为应用案例时需填写案例摘要');
      return;
    }
    setFormError(null);
    saveMutation.mutate();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            placeholder="编号 / 客户 / 现场"
            aria-label="按编号、客户或现场位置搜索应用记录"
            className="h-8 w-[240px] pl-8 text-[13px]"
          />
        </div>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="size-3.5" />
          新增试用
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
                  <TableHead className="px-3 text-[12px]">编号</TableHead>
                  <TableHead className="px-3 text-[12px]">项目</TableHead>
                  <TableHead className="px-3 text-[12px]">客户 / 项目</TableHead>
                  <TableHead className="px-3 text-[12px]">现场位置</TableHead>
                  <TableHead className="px-3 text-[12px]">产品</TableHead>
                  <TableHead className="px-3 text-[12px]">样品批次</TableHead>
                  <TableHead className="px-3 text-[12px]">应用日期</TableHead>
                  <TableHead className="px-3 text-[12px]">施工方法</TableHead>
                  <TableHead className="px-3 text-[12px]">经办人</TableHead>
                  <TableHead className="px-3 text-[12px]">跟踪日期</TableHead>
                  <TableHead className="px-3 text-[12px]">应用案例</TableHead>
                  <TableHead className="px-3 text-right text-[12px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? <TableSkeleton cols={COLUMN_COUNT} /> : null}
                {!isLoading
                  ? records.map((record: ApplicationRecord) => (
                      <TableRow key={record.id}>
                        <TableCell className="px-3 py-2.5">
                          <span className="doc-code">{record.code}</span>
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate px-3 py-2.5 text-[13px]">
                          {record.projectName ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate px-3 py-2.5 text-[13px]">
                          {record.customer}
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate px-3 py-2.5 text-[13px]">
                          {record.site ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[140px] truncate px-3 py-2.5 text-[13px]">
                          {record.product ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.sampleCode ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.appliedAt)}
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate px-3 py-2.5 text-[13px]">
                          {record.method ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-[13px]">
                          {record.handlerName ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.followUpAt)}
                        </TableCell>
                        <TableCell className="px-3 py-2.5">
                          {record.isCase ? (
                            <StatusPill tone="success">已生成案例</StatusPill>
                          ) : (
                            <StatusPill tone="neutral">未形成</StatusPill>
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
                    ))
                  : null}
              </TableBody>
            </Table>
            {!isLoading && records.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={MapPin}
                  title="尚无客户试用记录"
                  description="记录产品在现场的施工方法、客户评价与效果跟踪，形成应用案例并保留现场照片与视频（APP-01/02/03）。"
                  action={
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-3.5" />
                      新增应用记录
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
            <DialogTitle>{editing ? '编辑客户试用' : '新增客户试用'}</DialogTitle>
            <DialogDescription>
              记录现场施工方法与客户反馈；勾选已形成应用案例后可补写案例摘要。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="所属项目" required>
              <ProjectSelect
                value={form.projectId === '' ? null : form.projectId}
                onChange={(value: string) => updateForm({ projectId: value })}
              />
            </FormField>
            <FormField label="客户 / 项目" required>
              <Input
                value={form.customer}
                onChange={(event) => updateForm({ customer: event.target.value })}
                placeholder="客户名称与工程名称"
                aria-label="客户或项目名称"
                className="h-9"
              />
            </FormField>
            <FormField label="现场位置">
              <Input
                value={form.site}
                onChange={(event) => updateForm({ site: event.target.value })}
                placeholder="工程地点 / 部位"
                aria-label="现场位置"
                className="h-9"
              />
            </FormField>
            <FormField label="产品">
              <Input
                value={form.product}
                onChange={(event) => updateForm({ product: event.target.value })}
                placeholder="产品名称 / 型号"
                aria-label="产品"
                className="h-9"
              />
            </FormField>
            <FormField label="样品批次">
              <Input
                value={form.sampleCode}
                onChange={(event) => updateForm({ sampleCode: event.target.value })}
                placeholder="与实验、检测保持一致"
                aria-label="样品批次"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="方案版本">
              <Input
                value={form.solutionVersion}
                onChange={(event) => updateForm({ solutionVersion: event.target.value })}
                placeholder="如 V2.1"
                aria-label="方案版本"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="应用日期" required>
              <DateField
                value={form.appliedAt === '' ? null : form.appliedAt}
                onChange={(value) => updateForm({ appliedAt: value ?? '' })}
              />
            </FormField>
            <FormField label="跟踪日期">
              <DateField
                value={form.followUpAt === '' ? null : form.followUpAt}
                onChange={(value) => updateForm({ followUpAt: value ?? '' })}
              />
            </FormField>
            <FormField label="施工方法">
              <Input
                value={form.method}
                onChange={(event) => updateForm({ method: event.target.value })}
                placeholder="涂装道数、厚度、固化条件"
                aria-label="施工方法"
                className="h-9"
              />
            </FormField>
            <FormField label="经办人">
              <Input
                value={form.handlerName}
                onChange={(event) => updateForm({ handlerName: event.target.value })}
                placeholder="填写经办人姓名"
                aria-label="经办人姓名"
                className="h-9"
              />
            </FormField>
            <FormField label="应用条件" className="sm:col-span-2">
              <Textarea
                value={form.conditions}
                onChange={(event) => updateForm({ conditions: event.target.value })}
                rows={2}
                placeholder="环境温度、湿度、基材状态等现场条件"
                aria-label="应用条件"
              />
            </FormField>
            <FormField label="客户书面评价" className="sm:col-span-2">
              <Textarea
                value={form.customerFeedback}
                onChange={(event) => updateForm({ customerFeedback: event.target.value })}
                rows={2}
                placeholder="客户书面反馈或验收意见"
                aria-label="客户书面评价"
              />
            </FormField>
            <FormField
              label="效果跟踪记录"
              hint="每行一条，按时间顺序书写，详情页将以时间线展示"
              className="sm:col-span-2"
            >
              <Textarea
                value={form.effectTracking}
                onChange={(event) => updateForm({ effectTracking: event.target.value })}
                rows={4}
                placeholder={'2026-03-10 首月复查：无起泡、无脱落\n2026-06-12 三季复查：色差 ≤2 级'}
                aria-label="效果跟踪记录"
              />
            </FormField>
            <FormField label="现场证据说明" className="sm:col-span-2">
              <Textarea
                value={form.evidenceNote}
                onChange={(event) => updateForm({ evidenceNote: event.target.value })}
                rows={2}
                placeholder="现场照片、视频与签收单的存放说明"
                aria-label="现场证据说明"
              />
            </FormField>
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border bg-muted/30 px-3 py-2.5">
                <Checkbox
                  checked={form.isCase}
                  onCheckedChange={(checked) => updateForm({ isCase: checked === true })}
                  aria-label="标记为已形成应用案例"
                  className="mt-0.5"
                />
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-[12px] font-medium text-foreground">
                    已形成应用案例
                  </span>
                  <span className="block text-[11px] leading-relaxed text-muted-foreground">
                    勾选后该记录会计入应用案例，并需要填写案例摘要（APP-03）。
                  </span>
                </span>
              </label>
            </div>
            {form.isCase ? (
              <FormField label="案例摘要" required className="sm:col-span-2">
                <Textarea
                  value={form.caseSummary}
                  onChange={(event) => updateForm({ caseSummary: event.target.value })}
                  rows={3}
                  placeholder="案例背景、应用效果与可推广结论"
                  aria-label="案例摘要"
                />
              </FormField>
            ) : null}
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
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="tnum text-[16px]">{detail.code}</span>
                  {detail.isCase ? (
                    <StatusPill tone="success">应用案例</StatusPill>
                  ) : (
                    <StatusPill tone="neutral">未形成案例</StatusPill>
                  )}
                </DialogTitle>
                <DialogDescription>
                  {detail.customer} · {detail.projectName ?? '未关联项目'}
                </DialogDescription>
              </DialogHeader>
              <FieldList
                items={[
                  { label: '现场位置', value: detail.site },
                  { label: '产品', value: detail.product },
                  { label: '样品批次', value: detail.sampleCode, mono: true },
                  { label: '方案版本', value: detail.solutionVersion, mono: true },
                  { label: '应用日期', value: formatDate(detail.appliedAt), mono: true },
                  { label: '跟踪日期', value: formatDate(detail.followUpAt), mono: true },
                  { label: '施工方法', value: detail.method },
                  { label: '经办人', value: detail.handlerName },
                  { label: '应用条件', value: detail.conditions, span: 2 },
                  { label: '客户书面评价', value: detail.customerFeedback, span: 2 },
                  { label: '现场证据说明', value: detail.evidenceNote, span: 2 },
                  { label: '案例摘要', value: detail.caseSummary, span: 2 },
                ]}
              />
              <div className="space-y-2 border-t border-border pt-3">
                <h3 className="text-[13px] font-medium text-foreground">效果跟踪时间线</h3>
                {trackingLines.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">
                    尚无效果跟踪记录，可在编辑中按行补充复查结论。
                  </p>
                ) : (
                  <ol className="space-y-3 border-l border-border pl-4">
                    {trackingLines.map((line: string, index: number) => (
                      <li key={`tracking-${index}`} className="relative">
                        <span
                          className={`absolute top-1.5 -left-[21px] size-2 rounded-full border ${
                            index === trackingLines.length - 1
                              ? 'border-highlight bg-highlight'
                              : 'border-border bg-card'
                          }`}
                        />
                        <div className="tnum text-[11px] text-muted-foreground">
                          第 {index + 1} 次跟踪
                        </div>
                        <p className="text-[13px] leading-relaxed text-foreground">{line}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              <div className="border-t border-border pt-3">
                <FileManager
                  ownerType="application"
                  ownerId={detail.id}
                  projectId={detail.projectId}
                  ownerLabel={detail.code}
                  defaultCategory="application"
                  title="现场照片、视频与评价"
                  emptyHint="上传现场施工照片、视频与客户书面评价（APP-02）。"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                记录创建于 {formatDateTime(detail.createdAt)}
              </p>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApplicationTab;
