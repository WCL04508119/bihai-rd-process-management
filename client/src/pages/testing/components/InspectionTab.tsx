import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  QUALIFIED_RESULT_LABELS,
  QUALIFIED_RESULTS,
  type CreateInspectionRequest,
  type InspectionRecord,
  type InspectionValue,
  type QualifiedResult,
} from '@shared/api.interface';
import {
  createInspection,
  fetchInspections,
  updateInspection,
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

interface InspectionTabProps {
  projectId: string | null;
}

interface ValueRow {
  name: string;
  unit: string;
  value: string;
  conclusion: string;
}

interface InspectionFormState {
  projectId: string;
  agency: string;
  agencyQualification: string;
  sampleCode: string;
  sentAt: string;
  standard: string;
  requirement: string;
  expectedAt: string;
  fee: string;
  handlerName: string;
  reportNo: string;
  issuer: string;
  reportDate: string;
  conclusion: QualifiedResult;
  rectification: string;
  reinspectionOf: string;
  reportNote: string;
  values: ValueRow[];
}

const EMPTY_ROW: ValueRow = { name: '', unit: '', value: '', conclusion: '' };

const EMPTY_FORM: InspectionFormState = {
  projectId: '',
  agency: '',
  agencyQualification: '',
  sampleCode: '',
  sentAt: '',
  standard: '',
  requirement: '',
  expectedAt: '',
  fee: '',
  handlerName: '',
  reportNo: '',
  issuer: '',
  reportDate: '',
  conclusion: 'pending',
  rectification: '',
  reinspectionOf: '',
  reportNote: '',
  values: [],
};

const COLUMN_COUNT = 11;

const toRows = (values: InspectionValue[] | null): ValueRow[] =>
  (values ?? []).map((item: InspectionValue) => ({
    name: item.name,
    unit: item.unit ?? '',
    value: item.value,
    conclusion: item.conclusion ?? '',
  }));

const InspectionTab = ({ projectId }: InspectionTabProps) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const keyword = useDebounced(keywordInput);
  const [status, setStatus] = useState<string>(ALL_VALUE);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InspectionRecord | null>(null);
  const [form, setForm] = useState<InspectionFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [detail, setDetail] = useState<InspectionRecord | null>(null);

  useEffect(() => {
    setPage(1);
  }, [keyword, status, projectId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['inspections', projectId ?? '', keyword, status, page],
    queryFn: () =>
      fetchInspections({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        status: status === ALL_VALUE ? undefined : status,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const { data: pickerData } = useQuery({
    queryKey: ['inspections', 'picker', projectId ?? ''],
    queryFn: () =>
      fetchInspections({
        projectId: projectId ?? undefined,
        page: 1,
        pageSize: 100,
      }),
    staleTime: 30_000,
  });

  const pickerRecords: InspectionRecord[] = useMemo(
    () => pickerData?.items ?? [],
    [pickerData],
  );

  const records: InspectionRecord[] = data?.items ?? [];

  const codeOf = (id: string | null): string | null => {
    if (!id) return null;
    const found: InspectionRecord | undefined = pickerRecords.find(
      (item: InspectionRecord) => item.id === id,
    );
    return found ? found.code : null;
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const values: InspectionValue[] = form.values
        .filter((row: ValueRow) => row.name.trim() !== '' || row.value.trim() !== '')
        .map((row: ValueRow) => ({
          name: row.name.trim(),
          value: row.value.trim(),
          unit: optionalText(row.unit),
          conclusion: optionalText(row.conclusion),
        }));
      const body: CreateInspectionRequest = {
        projectId: form.projectId,
        sampleCode: optionalText(form.sampleCode),
        agency: form.agency.trim(),
        agencyQualification: optionalText(form.agencyQualification),
        sentAt: form.sentAt === '' ? null : form.sentAt,
        standard: optionalText(form.standard),
        requirement: optionalText(form.requirement),
        expectedAt: form.expectedAt === '' ? null : form.expectedAt,
        fee: optionalText(form.fee),
        handlerName: optionalText(form.handlerName),
        reportNo: optionalText(form.reportNo),
        issuer: optionalText(form.issuer),
        reportDate: form.reportDate === '' ? null : form.reportDate,
        reportValues: values,
        conclusion: form.conclusion,
        rectification: optionalText(form.rectification),
        reinspectionOf: form.reinspectionOf === '' ? null : form.reinspectionOf,
        reportNote: optionalText(form.reportNote),
      };
      return editing ? updateInspection(editing.id, body) : createInspection(body);
    },
    retry: false,
    onSuccess: async (record: InspectionRecord) => {
      toast.success(editing ? `检测记录 ${record.code} 已更新` : `检测记录 ${record.code} 已创建`);
      setFormOpen(false);
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ['inspections'] });
    },
    onError: (error: unknown) => {
      setFormError(getApiErrorMessage(error, '保存失败，请稍后重试'));
      toast.error(getApiErrorMessage(error, '保存失败'));
    },
  });

  const updateForm = (patch: Partial<InspectionFormState>) =>
    setForm((prev: InspectionFormState) => ({ ...prev, ...patch }));

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, projectId: projectId ?? '', values: [{ ...EMPTY_ROW }] });
    setFormError(null);
    setFormOpen(true);
  };

  const openReinspection = (record: InspectionRecord) => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      projectId: record.projectId,
      sampleCode: record.sampleCode ?? '',
      agency: record.agency,
      standard: record.standard ?? '',
      reportNo: '',
      conclusion: 'pending',
      reinspectionOf: record.id,
      values: [{ ...EMPTY_ROW }],
    });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (record: InspectionRecord) => {
    setEditing(record);
    setForm({
      projectId: record.projectId,
      agency: record.agency,
      agencyQualification: record.agencyQualification ?? '',
      sampleCode: record.sampleCode ?? '',
      sentAt: record.sentAt ?? '',
      standard: record.standard ?? '',
      requirement: record.requirement ?? '',
      expectedAt: record.expectedAt ?? '',
      fee: record.fee ?? '',
      handlerName: record.handlerName ?? '',
      reportNo: record.reportNo ?? '',
      issuer: record.issuer ?? '',
      reportDate: record.reportDate ?? '',
      conclusion: record.conclusion,
      rectification: record.rectification ?? '',
      reinspectionOf: record.reinspectionOf ?? '',
      reportNote: record.reportNote ?? '',
      values: toRows(record.reportValues),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submit = () => {
    if (form.projectId === '' || form.agency.trim() === '') {
      setFormError('请选择所属项目并填写送检机构');
      return;
    }
    setFormError(null);
    saveMutation.mutate();
  };

  const updateRow = (index: number, patch: Partial<ValueRow>) => {
    setForm((prev: InspectionFormState) => ({
      ...prev,
      values: prev.values.map((row: ValueRow, rowIndex: number) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    }));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              placeholder="编号 / 机构 / 报告号"
              aria-label="按编号、机构或报告号搜索检测记录"
              className="h-8 w-[220px] pl-8 text-[13px]"
            />
          </div>
          <FilterSelect
            value={status}
            onChange={setStatus}
            options={QUALIFIED_OPTIONS}
            placeholder="全部结论"
            ariaLabel="按合格结论筛选检测记录"
          />
        </div>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="size-3.5" />
          新增送检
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
                  <TableHead className="px-3 text-[12px]">送检机构</TableHead>
                  <TableHead className="px-3 text-[12px]">样品批次</TableHead>
                  <TableHead className="px-3 text-[12px]">送样时间</TableHead>
                  <TableHead className="px-3 text-[12px]">预计完成</TableHead>
                  <TableHead className="px-3 text-[12px]">报告编号</TableHead>
                  <TableHead className="px-3 text-[12px]">结论</TableHead>
                  <TableHead className="px-3 text-[12px]">费用</TableHead>
                  <TableHead className="px-3 text-[12px]">经办人</TableHead>
                  <TableHead className="px-3 text-right text-[12px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? <TableSkeleton cols={COLUMN_COUNT} /> : null}
                {!isLoading
                  ? records.map((record: InspectionRecord) => (
                      <TableRow key={record.id}>
                        <TableCell className="px-3 py-2.5">
                          <span className="doc-code">{record.code}</span>
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate px-3 py-2.5 text-[13px]">
                          {record.projectName ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate px-3 py-2.5 text-[13px]">
                          {record.agency}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.sampleCode ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.sentAt)}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.expectedAt)}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.reportNo ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5">
                          <StatusPill tone={qualifiedTone(record.conclusion)}>
                            {QUALIFIED_RESULT_LABELS[record.conclusion]}
                          </StatusPill>
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.fee ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-[13px]">
                          {record.handlerName ?? '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-right">
                          <div className="flex flex-wrap justify-end gap-1">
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
                            {record.conclusion === 'unqualified' ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-[12px] text-status-warning"
                                onClick={() => openReinspection(record)}
                              >
                                <RotateCcw className="size-3.5" />
                                创建整改复检
                              </Button>
                            ) : null}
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
                  icon={ClipboardCheck}
                  title="尚无第三方检测记录"
                  description="登记送检机构、检测标准、报告编号与合格结论；不合格记录可直接创建关联的整改复检（TEST-01/02）。"
                  action={
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-3.5" />
                      新增送检记录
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
            <DialogTitle>{editing ? '编辑检测记录' : '新增第三方检测'}</DialogTitle>
            <DialogDescription>
              记录送检信息、检测值与合格结论；不合格后可创建关联的整改复检。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="所属项目" required>
              <ProjectSelect
                value={form.projectId === '' ? null : form.projectId}
                onChange={(value: string) => updateForm({ projectId: value })}
              />
            </FormField>
            <FormField label="送检机构" required>
              <Input
                value={form.agency}
                onChange={(event) => updateForm({ agency: event.target.value })}
                placeholder="检测机构名称"
                aria-label="送检机构"
                className="h-9"
              />
            </FormField>
            <FormField label="资质或能力证明" className="sm:col-span-2">
              <Input
                value={form.agencyQualification}
                onChange={(event) => updateForm({ agencyQualification: event.target.value })}
                placeholder="CMA / CNAS 证书编号或能力范围"
                aria-label="资质或能力证明"
                className="h-9"
              />
            </FormField>
            <FormField label="样品批次">
              <Input
                value={form.sampleCode}
                onChange={(event) => updateForm({ sampleCode: event.target.value })}
                placeholder="样品编号 / 批次"
                aria-label="样品批次"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="送样时间">
              <DateField
                value={form.sentAt === '' ? null : form.sentAt}
                onChange={(value) => updateForm({ sentAt: value ?? '' })}
              />
            </FormField>
            <FormField label="预计完成时间">
              <DateField
                value={form.expectedAt === '' ? null : form.expectedAt}
                onChange={(value) => updateForm({ expectedAt: value ?? '' })}
              />
            </FormField>
            <FormField label="费用">
              <Input
                value={form.fee}
                onChange={(event) => updateForm({ fee: event.target.value })}
                placeholder="如 12000 元"
                aria-label="费用"
                className="h-9"
              />
            </FormField>
            <FormField label="检测标准及要求" className="sm:col-span-2">
              <Textarea
                value={form.standard}
                onChange={(event) => updateForm({ standard: event.target.value })}
                rows={2}
                placeholder="检测依据标准与项目要求"
                aria-label="检测标准"
              />
            </FormField>
            <FormField label="具体要求补充" className="sm:col-span-2">
              <Textarea
                value={form.requirement}
                onChange={(event) => updateForm({ requirement: event.target.value })}
                rows={2}
                placeholder="试样状态、养护条件等附加要求"
                aria-label="检测要求"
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
            <FormField label="关联原报告" hint="复检时选择不合格的检测记录">
              <Select
                value={form.reinspectionOf === '' ? 'none' : form.reinspectionOf}
                onValueChange={(value: string) =>
                  updateForm({ reinspectionOf: value === 'none' ? '' : value })
                }
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="非复检记录" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">非复检记录</SelectItem>
                  {pickerRecords.map((item: InspectionRecord) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className="tnum mr-1.5 text-[11px] text-muted-foreground">
                        {item.code}
                      </span>
                      {item.agency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="报告编号">
              <Input
                value={form.reportNo}
                onChange={(event) => updateForm({ reportNo: event.target.value })}
                placeholder="检测报告编号"
                aria-label="报告编号"
                className="tnum h-9"
              />
            </FormField>
            <FormField label="出具单位">
              <Input
                value={form.issuer}
                onChange={(event) => updateForm({ issuer: event.target.value })}
                placeholder="报告出具单位"
                aria-label="出具单位"
                className="h-9"
              />
            </FormField>
            <FormField label="报告日期">
              <DateField
                value={form.reportDate === '' ? null : form.reportDate}
                onChange={(value) => updateForm({ reportDate: value ?? '' })}
              />
            </FormField>
            <FormField label="合格结论">
              <Select
                value={form.conclusion}
                onValueChange={(value: string) =>
                  updateForm({ conclusion: toQualifiedResult(value) })
                }
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="选择结论" />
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
            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <div className="text-[12px] font-medium text-foreground">检测值</div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateForm({ values: [...form.values, { ...EMPTY_ROW }] })
                  }
                >
                  <Plus className="size-3.5" />
                  增加一行
                </Button>
              </div>
              {form.values.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-[12px] text-muted-foreground">
                  尚无检测值行，可按报告逐项增加项目名、单位、数值与结论。
                </p>
              ) : (
                <div className="space-y-2">
                  {form.values.map((row: ValueRow, index: number) => (
                    <div
                      key={`value-row-${index}`}
                      className="grid grid-cols-1 gap-2 rounded-md border border-border bg-card p-2.5 sm:grid-cols-[1.4fr_0.8fr_1fr_1fr_auto]"
                    >
                      <Input
                        value={row.name}
                        onChange={(event) => updateRow(index, { name: event.target.value })}
                        placeholder="项目名"
                        aria-label={`第 ${index + 1} 行项目名`}
                        className="h-8 text-[12px]"
                      />
                      <Input
                        value={row.unit}
                        onChange={(event) => updateRow(index, { unit: event.target.value })}
                        placeholder="单位"
                        aria-label={`第 ${index + 1} 行单位`}
                        className="h-8 text-[12px]"
                      />
                      <Input
                        value={row.value}
                        onChange={(event) => updateRow(index, { value: event.target.value })}
                        placeholder="数值"
                        aria-label={`第 ${index + 1} 行数值`}
                        className="tnum h-8 text-[12px]"
                      />
                      <Input
                        value={row.conclusion}
                        onChange={(event) => updateRow(index, { conclusion: event.target.value })}
                        placeholder="结论"
                        aria-label={`第 ${index + 1} 行结论`}
                        className="h-8 text-[12px]"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`删除第 ${index + 1} 行检测值`}
                        className="size-8 text-muted-foreground hover:text-status-overdue"
                        onClick={() =>
                          updateForm({
                            values: form.values.filter(
                              (_item: ValueRow, rowIndex: number) => rowIndex !== index,
                            ),
                          })
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <FormField label="整改措施" className="sm:col-span-2">
              <Textarea
                value={form.rectification}
                onChange={(event) => updateForm({ rectification: event.target.value })}
                rows={2}
                placeholder="不合格项的原因分析与整改措施"
                aria-label="整改措施"
              />
            </FormField>
            <FormField label="报告说明" className="sm:col-span-2">
              <Textarea
                value={form.reportNote}
                onChange={(event) => updateForm({ reportNote: event.target.value })}
                rows={2}
                placeholder="报告存放位置或扫描件说明"
                aria-label="报告说明"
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
                  <StatusPill tone={qualifiedTone(detail.conclusion)}>
                    {QUALIFIED_RESULT_LABELS[detail.conclusion]}
                  </StatusPill>
                </DialogTitle>
                <DialogDescription>
                  {detail.projectName ?? '未关联项目'} · {detail.agency}
                </DialogDescription>
              </DialogHeader>
              <FieldList
                items={[
                  { label: '样品批次', value: detail.sampleCode, mono: true },
                  { label: '经办人', value: detail.handlerName },
                  { label: '送样时间', value: formatDate(detail.sentAt), mono: true },
                  { label: '预计完成', value: formatDate(detail.expectedAt), mono: true },
                  { label: '报告编号', value: detail.reportNo, mono: true },
                  { label: '出具单位', value: detail.issuer },
                  { label: '报告日期', value: formatDate(detail.reportDate), mono: true },
                  { label: '费用', value: detail.fee },
                  { label: '资质或能力证明', value: detail.agencyQualification, span: 2 },
                  { label: '检测标准及要求', value: detail.standard, span: 2 },
                  { label: '具体要求补充', value: detail.requirement, span: 2 },
                  {
                    label: '关联原报告',
                    value: detail.reinspectionOf
                      ? (codeOf(detail.reinspectionOf) ?? '已关联复检来源')
                      : null,
                  },
                  { label: '整改措施', value: detail.rectification, span: 2 },
                  { label: '报告说明', value: detail.reportNote, span: 2 },
                ]}
              />
              <div className="space-y-2 border-t border-border pt-3">
                <h3 className="text-[13px] font-medium text-foreground">检测值</h3>
                {detail.reportValues && detail.reportValues.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/60">
                        <TableHead className="px-3 text-[12px]">项目</TableHead>
                        <TableHead className="px-3 text-[12px]">数值</TableHead>
                        <TableHead className="px-3 text-[12px]">单位</TableHead>
                        <TableHead className="px-3 text-[12px]">结论</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detail.reportValues.map((item: InspectionValue, index: number) => (
                        <TableRow key={`report-value-${index}`}>
                          <TableCell className="px-3 py-2 text-[13px]">{item.name}</TableCell>
                          <TableCell className="tnum px-3 py-2 text-[12px]">{item.value}</TableCell>
                          <TableCell className="px-3 py-2 text-[12px]">
                            {item.unit ?? '—'}
                          </TableCell>
                          <TableCell className="px-3 py-2 text-[12px]">
                            {item.conclusion ?? '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-[12px] text-muted-foreground">未录入分项检测值。</p>
                )}
              </div>
              <div className="border-t border-border pt-3">
                <FileManager
                  ownerType="inspection"
                  ownerId={detail.id}
                  projectId={detail.projectId}
                  ownerLabel={detail.code}
                  defaultCategory="inspection"
                  title="检测报告与资质文件"
                  emptyHint="上传检测报告扫描件、机构资质证明。"
                />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InspectionTab;
