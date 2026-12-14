import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Paperclip, Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  QUALIFIED_RESULT_LABELS,
  QUALIFIED_RESULTS,
  type CreateValidationRequest,
  type QualifiedResult,
  type StandardRecord,
  type ValidationRecord,
} from '@shared/api.interface';
import {
  createValidation,
  fetchStandards,
  fetchValidations,
  updateValidation,
} from '@client/src/api/quality';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import { StatusPill, qualifiedTone } from '@client/src/components/common/StatusPill';
import FieldList from '@client/src/components/common/FieldList';
import FileManager from '@client/src/components/common/FileManager';
import DateField from '@client/src/components/common/DateField';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import EmptyState from '@client/src/components/common/EmptyState';
import {
  ALL_VALUE,
  ErrorState,
  FilterSelect,
  FormField,
  PAGE_SIZE,
  Pager,
  QUALIFIED_OPTIONS,
  TableSkeleton,
  formatDate,
  optionalText,
  toQualifiedResult,
  useDebounced,
} from './shared';

interface ValidationTabProps {
  projectId: string | null;
}

interface ValidationFormState {
  projectId: string;
  sampleCode: string;
  plan: string;
  method: string;
  equipment: string;
  testerName: string;
  testedAt: string;
  standardId: string;
  targetValue: string;
  measuredValue: string;
  unit: string;
  uncertainty: string;
  anomaly: string;
  qualified: QualifiedResult;
  fileNote: string;
}

const EMPTY_FORM: ValidationFormState = {
  projectId: '',
  sampleCode: '',
  plan: '',
  method: '',
  equipment: '',
  testerName: '',
  testedAt: '',
  standardId: '',
  targetValue: '',
  measuredValue: '',
  unit: '',
  uncertainty: '',
  anomaly: '',
  qualified: 'unknown',
  fileNote: '',
};

const COLUMN_COUNT = 11;

const ValidationTab = ({ projectId }: ValidationTabProps) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const keyword = useDebounced(keywordInput);
  const [status, setStatus] = useState<string>(ALL_VALUE);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ValidationRecord | null>(null);
  const [form, setForm] = useState<ValidationFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ValidationRecord | null>(null);

  useEffect(() => {
    setPage(1);
  }, [keyword, status, projectId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['validations', projectId ?? '', keyword, status, page],
    queryFn: () =>
      fetchValidations({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        status: status === ALL_VALUE ? undefined : status,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const { data: standardData } = useQuery({
    queryKey: ['standards', 'picker'],
    queryFn: () => fetchStandards({ page: 1, pageSize: 100 }),
    staleTime: 60_000,
  });

  const standards: StandardRecord[] = useMemo(
    () => standardData?.items ?? [],
    [standardData],
  );

  const records: ValidationRecord[] = data?.items ?? [];

  const saveMutation = useMutation({
    mutationFn: () => {
      const standard: StandardRecord | undefined = standards.find(
        (item: StandardRecord) => item.id === form.standardId,
      );
      const body: CreateValidationRequest = {
        projectId: form.projectId,
        sampleCode: optionalText(form.sampleCode),
        plan: optionalText(form.plan),
        method: optionalText(form.method),
        equipment: optionalText(form.equipment),
        testerName: optionalText(form.testerName),
        testedAt: form.testedAt,
        standardId: form.standardId === '' ? null : form.standardId,
        standardLabel: standard ? `${standard.code} ${standard.name}` : undefined,
        targetValue: optionalText(form.targetValue),
        measuredValue: optionalText(form.measuredValue),
        unit: optionalText(form.unit),
        uncertainty: optionalText(form.uncertainty),
        anomaly: optionalText(form.anomaly),
        qualified: form.qualified,
        fileNote: optionalText(form.fileNote),
      };
      return editing ? updateValidation(editing.id, body) : createValidation(body);
    },
    retry: false,
    onSuccess: async (record: ValidationRecord) => {
      toast.success(editing ? `验证记录 ${record.code} 已更新` : `验证记录 ${record.code} 已创建`);
      setFormOpen(false);
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ['validations'] });
    },
    onError: (error: unknown) => {
      setFormError(getApiErrorMessage(error, '保存失败，请稍后重试'));
      toast.error(getApiErrorMessage(error, '保存失败'));
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, projectId: projectId ?? '' });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (record: ValidationRecord) => {
    setEditing(record);
    setForm({
      projectId: record.projectId,
      sampleCode: record.sampleCode ?? '',
      plan: record.plan ?? '',
      method: record.method ?? '',
      equipment: record.equipment ?? '',
      testerName: record.testerName ?? '',
      testedAt: record.testedAt,
      standardId: record.standardId ?? '',
      targetValue: record.targetValue ?? '',
      measuredValue: record.measuredValue ?? '',
      unit: record.unit ?? '',
      uncertainty: record.uncertainty ?? '',
      anomaly: record.anomaly ?? '',
      qualified: record.qualified,
      fileNote: record.fileNote ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submit = () => {
    if (form.projectId === '' || form.testedAt === '') {
      setFormError('请选择所属项目并填写检测日期');
      return;
    }
    setFormError(null);
    saveMutation.mutate();
  };

  const updateForm = (patch: Partial<ValidationFormState>) =>
    setForm((prev: ValidationFormState) => ({ ...prev, ...patch }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              placeholder="编号 / 样品 / 方法"
              aria-label="按编号、样品或方法搜索内部验证"
              className="h-8 w-[220px] pl-8 text-[13px]"
            />
          </div>
          <FilterSelect
            value={status}
            onChange={setStatus}
            options={QUALIFIED_OPTIONS}
            placeholder="全部结论"
            ariaLabel="按是否合格筛选"
          />
        </div>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="size-3.5" />
          新增验证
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
                  <TableHead className="px-3 text-[12px]">样品编号</TableHead>
                  <TableHead className="px-3 text-[12px]">检测方法</TableHead>
                  <TableHead className="px-3 text-[12px]">设备</TableHead>
                  <TableHead className="px-3 text-[12px]">检测人</TableHead>
                  <TableHead className="px-3 text-[12px]">检测日期</TableHead>
                  <TableHead className="px-3 text-[12px]">目标 / 实测 / 单位</TableHead>
                  <TableHead className="px-3 text-[12px]">是否合格</TableHead>
                  <TableHead className="px-3 text-[12px]">原始数据</TableHead>
                  <TableHead className="px-3 text-right text-[12px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? <TableSkeleton cols={COLUMN_COUNT} /> : null}
                {!isLoading
                  ? records.map((record: ValidationRecord) => (
                      <TableRow key={record.id}>
                        <TableCell className="px-3 py-2.5">
                          <span className="doc-code">{record.code}</span>
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate px-3 py-2.5 text-[13px]">
                          {record.projectName ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.sampleCode ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate px-3 py-2.5 text-[13px]">
                          {record.method ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate px-3 py-2.5 text-[13px]">
                          {record.equipment ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-[13px]">
                          {record.testerName ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.testedAt)}
                        </TableCell>
                        <TableCell className="tnum max-w-[190px] truncate px-3 py-2.5 text-[12px]">
                          {record.targetValue ?? '—'} / {record.measuredValue ?? '—'}{' '}
                          {record.unit ?? ''}
                        </TableCell>
                        <TableCell className="px-3 py-2.5">
                          <StatusPill tone={qualifiedTone(record.qualified)}>
                            {QUALIFIED_RESULT_LABELS[record.qualified]}
                          </StatusPill>
                        </TableCell>
                        <TableCell className="px-3 py-2.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-[12px]"
                            onClick={() => setDetail(record)}
                          >
                            <Paperclip className="size-3.5" />
                            {record.fileNote ? '查看' : '上传'}
                          </Button>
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
                  icon={FlaskConical}
                  title="尚无内部验证记录"
                  description="内部验证用于按标准检测方法复核样品的性能指标，记录目标值、实测值与是否合格，并保留原始数据附件（VAL-01）。"
                  action={
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-3.5" />
                      新增验证记录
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
            <DialogTitle>{editing ? '编辑内部验证' : '新增内部验证'}</DialogTitle>
            <DialogDescription>
              按检测方法记录目标值与实测值，判定是否合格；原始数据附件在保存后上传。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="所属项目" required>
              <ProjectSelect
                value={form.projectId === '' ? null : form.projectId}
                onChange={(value: string) => updateForm({ projectId: value })}
              />
            </FormField>
            <FormField label="样品编号">
              <Input
                value={form.sampleCode}
                onChange={(event) => updateForm({ sampleCode: event.target.value })}
                placeholder="与实验室样品编号保持一致"
                aria-label="样品编号"
                className="h-9"
              />
            </FormField>
            <FormField label="测试计划" className="sm:col-span-2">
              <Textarea
                value={form.plan}
                onChange={(event) => updateForm({ plan: event.target.value })}
                rows={2}
                placeholder="引用技术方案或检验计划条目"
                aria-label="测试计划"
              />
            </FormField>
            <FormField label="检测方法">
              <Input
                value={form.method}
                onChange={(event) => updateForm({ method: event.target.value })}
                placeholder="如 GB/T 5210 拉开法"
                aria-label="检测方法"
                className="h-9"
              />
            </FormField>
            <FormField label="设备">
              <Input
                value={form.equipment}
                onChange={(event) => updateForm({ equipment: event.target.value })}
                placeholder="设备名称 / 编号"
                aria-label="设备"
                className="h-9"
              />
            </FormField>
            <FormField label="检测人员">
              <Input
                value={form.testerName}
                onChange={(event) => updateForm({ testerName: event.target.value })}
                placeholder="填写检测人姓名"
                aria-label="检测人员姓名"
                className="h-9"
              />
            </FormField>
            <FormField label="检测日期" required>
              <DateField
                value={form.testedAt === '' ? null : form.testedAt}
                onChange={(value) => updateForm({ testedAt: value ?? '' })}
              />
            </FormField>
            <FormField label="关联标准" hint="可选，取自标准资料库">
              <Select
                value={form.standardId === '' ? 'none' : form.standardId}
                onValueChange={(value: string) =>
                  updateForm({ standardId: value === 'none' ? '' : value })
                }
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="不关联标准" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联标准</SelectItem>
                  {standards.map((standard: StandardRecord) => (
                    <SelectItem key={standard.id} value={standard.id}>
                      <span className="tnum mr-1.5 text-[11px] text-muted-foreground">
                        {standard.code}
                      </span>
                      {standard.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="是否合格">
              <Select
                value={form.qualified}
                onValueChange={(value: string) => updateForm({ qualified: toQualifiedResult(value) })}
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="选择判定" />
                </SelectTrigger>
                <SelectContent>
                  {QUALIFIED_RESULTS.map((value: QualifiedResult) => (
                    <SelectItem key={value} value={value}>
                      {QUALIFIED_RESULT_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="目标值">
              <Input
                value={form.targetValue}
                onChange={(event) => updateForm({ targetValue: event.target.value })}
                placeholder="如 ≥5"
                aria-label="目标值"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="实测值">
              <Input
                value={form.measuredValue}
                onChange={(event) => updateForm({ measuredValue: event.target.value })}
                placeholder="如 6.2"
                aria-label="实测值"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="单位">
              <Input
                value={form.unit}
                onChange={(event) => updateForm({ unit: event.target.value })}
                placeholder="如 MPa"
                aria-label="单位"
                className="h-9"
              />
            </FormField>
            <FormField label="不确定度或异常情况">
              <Input
                value={form.uncertainty}
                onChange={(event) => updateForm({ uncertainty: event.target.value })}
                placeholder="测量不确定度 / 异常现象"
                aria-label="不确定度或异常情况"
                className="h-9"
              />
            </FormField>
            <FormField label="异常说明" className="sm:col-span-2">
              <Textarea
                value={form.anomaly}
                onChange={(event) => updateForm({ anomaly: event.target.value })}
                rows={2}
                placeholder="记录偏离、环境或操作异常"
                aria-label="异常说明"
              />
            </FormField>
            <FormField label="附件说明" className="sm:col-span-2">
              <Textarea
                value={form.fileNote}
                onChange={(event) => updateForm({ fileNote: event.target.value })}
                rows={2}
                placeholder="原始记录、仪器导出数据的存放说明"
                aria-label="附件说明"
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
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="tnum text-[16px]">{detail.code}</span>
                  <StatusPill tone={qualifiedTone(detail.qualified)}>
                    {QUALIFIED_RESULT_LABELS[detail.qualified]}
                  </StatusPill>
                </DialogTitle>
                <DialogDescription>
                  {detail.projectName ?? '未关联项目'} · 检测日期 {formatDate(detail.testedAt)}
                </DialogDescription>
              </DialogHeader>
              <FieldList
                items={[
                  { label: '所属项目', value: detail.projectName },
                  { label: '样品编号', value: detail.sampleCode, mono: true },
                  { label: '检测方法', value: detail.method },
                  { label: '设备', value: detail.equipment },
                  { label: '检测人员', value: detail.testerName },
                  { label: '检测日期', value: formatDate(detail.testedAt), mono: true },
                  { label: '关联标准', value: detail.standardLabel },
                  { label: '目标值', value: detail.targetValue, mono: true },
                  { label: '实测值', value: detail.measuredValue, mono: true },
                  { label: '单位', value: detail.unit },
                  { label: '不确定度', value: detail.uncertainty },
                  { label: '附件说明', value: detail.fileNote },
                  { label: '测试计划', value: detail.plan, span: 2 },
                  { label: '异常情况', value: detail.anomaly, span: 2 },
                ]}
              />
              <div className="border-t border-border pt-3">
                <FileManager
                  ownerType="validation"
                  ownerId={detail.id}
                  projectId={detail.projectId}
                  ownerLabel={detail.code}
                  defaultCategory="performance"
                  title="原始数据附件"
                  emptyHint="上传仪器导出数据、原始谱图或现场记录照片。"
                />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ValidationTab;
