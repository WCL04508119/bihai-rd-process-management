import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Factory, Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { CreatePilotRequest, PilotRecord } from '@shared/api.interface';
import { createPilot, fetchPilots, updatePilot } from '@client/src/api/quality';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import FieldList from '@client/src/components/common/FieldList';
import FileManager from '@client/src/components/common/FileManager';
import DateField from '@client/src/components/common/DateField';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import EmptyState from '@client/src/components/common/EmptyState';
import {
  ErrorState,
  FormField,
  FormSection,
  PAGE_SIZE,
  Pager,
  TableSkeleton,
  formatDate,
  optionalText,
  useDebounced,
} from './shared';

interface PilotTabProps {
  projectId: string | null;
}

interface PilotFormState {
  projectId: string;
  pilotDate: string;
  participants: string;
  solutionVersion: string;
  scale: string;
  equipment: string;
  keyProcess: string;
  criteria: string;
  processRecord: string;
  outputBatch: string;
  anomaly: string;
  corrective: string;
  performanceResult: string;
  labComparison: string;
  reportNote: string;
}

const EMPTY_FORM: PilotFormState = {
  projectId: '',
  pilotDate: '',
  participants: '',
  solutionVersion: '',
  scale: '',
  equipment: '',
  keyProcess: '',
  criteria: '',
  processRecord: '',
  outputBatch: '',
  anomaly: '',
  corrective: '',
  performanceResult: '',
  labComparison: '',
  reportNote: '',
};

const COLUMN_COUNT = 9;

const PilotTab = ({ projectId }: PilotTabProps) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const keyword = useDebounced(keywordInput);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PilotRecord | null>(null);
  const [form, setForm] = useState<PilotFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [detail, setDetail] = useState<PilotRecord | null>(null);

  useEffect(() => {
    setPage(1);
  }, [keyword, projectId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pilots', projectId ?? '', keyword, page],
    queryFn: () =>
      fetchPilots({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const records: PilotRecord[] = data?.items ?? [];

  const saveMutation = useMutation({
    mutationFn: () => {
      const body: CreatePilotRequest = {
        projectId: form.projectId,
        pilotDate: form.pilotDate,
        participants: optionalText(form.participants),
        solutionVersion: optionalText(form.solutionVersion),
        scale: optionalText(form.scale),
        equipment: optionalText(form.equipment),
        keyProcess: optionalText(form.keyProcess),
        criteria: optionalText(form.criteria),
        processRecord: optionalText(form.processRecord),
        outputBatch: optionalText(form.outputBatch),
        anomaly: optionalText(form.anomaly),
        corrective: optionalText(form.corrective),
        performanceResult: optionalText(form.performanceResult),
        labComparison: optionalText(form.labComparison),
        reportNote: optionalText(form.reportNote),
      };
      return editing ? updatePilot(editing.id, body) : createPilot(body);
    },
    retry: false,
    onSuccess: async (record: PilotRecord) => {
      toast.success(editing ? `中试记录 ${record.code} 已更新` : `中试记录 ${record.code} 已创建`);
      setFormOpen(false);
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ['pilots'] });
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

  const openEdit = (record: PilotRecord) => {
    setEditing(record);
    setForm({
      projectId: record.projectId,
      pilotDate: record.pilotDate,
      participants: record.participants ?? '',
      solutionVersion: record.solutionVersion ?? '',
      scale: record.scale ?? '',
      equipment: record.equipment ?? '',
      keyProcess: record.keyProcess ?? '',
      criteria: record.criteria ?? '',
      processRecord: record.processRecord ?? '',
      outputBatch: record.outputBatch ?? '',
      anomaly: record.anomaly ?? '',
      corrective: record.corrective ?? '',
      performanceResult: record.performanceResult ?? '',
      labComparison: record.labComparison ?? '',
      reportNote: record.reportNote ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submit = () => {
    if (form.projectId === '' || form.pilotDate === '') {
      setFormError('请选择所属项目并填写中试日期');
      return;
    }
    setFormError(null);
    saveMutation.mutate();
  };

  const updateForm = (patch: Partial<PilotFormState>) =>
    setForm((prev: PilotFormState) => ({ ...prev, ...patch }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            placeholder="编号 / 参与人 / 批次"
            aria-label="按编号、参与人或批次搜索中试记录"
            className="h-8 w-[240px] pl-8 text-[13px]"
          />
        </div>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="size-3.5" />
          新增中试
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
                  <TableHead className="px-3 text-[12px]">中试日期</TableHead>
                  <TableHead className="px-3 text-[12px]">参与人</TableHead>
                  <TableHead className="px-3 text-[12px]">方案版本</TableHead>
                  <TableHead className="px-3 text-[12px]">生产规模</TableHead>
                  <TableHead className="px-3 text-[12px]">产出批次</TableHead>
                  <TableHead className="px-3 text-[12px]">与实验室结果比较</TableHead>
                  <TableHead className="px-3 text-right text-[12px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? <TableSkeleton cols={COLUMN_COUNT} /> : null}
                {!isLoading
                  ? records.map((record: PilotRecord) => (
                      <TableRow key={record.id}>
                        <TableCell className="px-3 py-2.5">
                          <span className="doc-code">{record.code}</span>
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate px-3 py-2.5 text-[13px]">
                          {record.projectName ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {formatDate(record.pilotDate)}
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate px-3 py-2.5 text-[13px]">
                          {record.participants ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.solutionVersion ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[140px] truncate px-3 py-2.5 text-[13px]">
                          {record.scale ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2.5 text-[12px]">
                          {record.outputBatch ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate px-3 py-2.5 text-[12px]">
                          {record.labComparison ?? '—'}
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
                  icon={Factory}
                  title="尚无中试记录"
                  description="中试记录实验室配方在放大装置上的工艺与产出，包含判定条件、产出批次与和实验室结果的比较（PIL-01/02）。"
                  action={
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-3.5" />
                      新增中试记录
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
            <DialogTitle>{editing ? '编辑中试记录' : '新增中试记录'}</DialogTitle>
            <DialogDescription>先记录中试组织信息，再记录中试结果与工艺修正。</DialogDescription>
          </DialogHeader>
          <FormSection title="中试记录" description="时间、人员、方案版本与工艺条件">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="所属项目" required>
                <ProjectSelect
                  value={form.projectId === '' ? null : form.projectId}
                  onChange={(value: string) => updateForm({ projectId: value })}
                />
              </FormField>
              <FormField label="中试日期" required>
                <DateField
                  value={form.pilotDate === '' ? null : form.pilotDate}
                  onChange={(value) => updateForm({ pilotDate: value ?? '' })}
                />
              </FormField>
              <FormField label="参与人">
                <Input
                  value={form.participants}
                  onChange={(event) => updateForm({ participants: event.target.value })}
                  placeholder="多个姓名以顿号分隔"
                  aria-label="参与人"
                  className="h-9"
                />
              </FormField>
              <FormField label="对应方案版本">
                <Input
                  value={form.solutionVersion}
                  onChange={(event) => updateForm({ solutionVersion: event.target.value })}
                  placeholder="如 V2.1"
                  aria-label="对应方案版本"
                  className="tnum h-9"
                />
              </FormField>
              <FormField label="生产规模">
                <Input
                  value={form.scale}
                  onChange={(event) => updateForm({ scale: event.target.value })}
                  placeholder="如 200 kg / 5 m²"
                  aria-label="生产规模"
                  className="h-9"
                />
              </FormField>
              <FormField label="设备">
                <Input
                  value={form.equipment}
                  onChange={(event) => updateForm({ equipment: event.target.value })}
                  placeholder="中试设备与编号"
                  aria-label="设备"
                  className="h-9"
                />
              </FormField>
              <FormField label="关键工艺" className="sm:col-span-2">
                <Textarea
                  value={form.keyProcess}
                  onChange={(event) => updateForm({ keyProcess: event.target.value })}
                  rows={2}
                  placeholder="放大过程中的关键工艺参数"
                  aria-label="关键工艺"
                />
              </FormField>
              <FormField label="判定条件" className="sm:col-span-2">
                <Textarea
                  value={form.criteria}
                  onChange={(event) => updateForm({ criteria: event.target.value })}
                  rows={2}
                  placeholder="判定中试是否通过的指标与阈值"
                  aria-label="判定条件"
                />
              </FormField>
            </div>
          </FormSection>
          <FormSection title="中试结果" description="现场记录、产出批次与和实验室结果的比较">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="现场工艺记录" className="sm:col-span-2">
                <Textarea
                  value={form.processRecord}
                  onChange={(event) => updateForm({ processRecord: event.target.value })}
                  rows={3}
                  placeholder="温度、时间、粘度、涂装道数等实际执行记录"
                  aria-label="现场工艺记录"
                />
              </FormField>
              <FormField label="产出批次">
                <Input
                  value={form.outputBatch}
                  onChange={(event) => updateForm({ outputBatch: event.target.value })}
                  placeholder="产出批次号"
                  aria-label="产出批次"
                  className="tnum h-9"
                />
              </FormField>
              <FormField label="性能检测结果">
                <Input
                  value={form.performanceResult}
                  onChange={(event) => updateForm({ performanceResult: event.target.value })}
                  placeholder="关键性能实测结果"
                  aria-label="性能检测结果"
                  className="h-9"
                />
              </FormField>
              <FormField label="异常">
                <Textarea
                  value={form.anomaly}
                  onChange={(event) => updateForm({ anomaly: event.target.value })}
                  rows={2}
                  placeholder="异常现象与发生环节"
                  aria-label="异常"
                />
              </FormField>
              <FormField label="修正措施">
                <Textarea
                  value={form.corrective}
                  onChange={(event) => updateForm({ corrective: event.target.value })}
                  rows={2}
                  placeholder="针对异常的工艺修正"
                  aria-label="修正措施"
                />
              </FormField>
              <FormField label="与实验室结果比较" className="sm:col-span-2">
                <Textarea
                  value={form.labComparison}
                  onChange={(event) => updateForm({ labComparison: event.target.value })}
                  rows={3}
                  placeholder="中试结果与实验室数据的偏差与原因分析"
                  aria-label="与实验室结果比较"
                />
              </FormField>
              <FormField label="中试报告说明" className="sm:col-span-2">
                <Textarea
                  value={form.reportNote}
                  onChange={(event) => updateForm({ reportNote: event.target.value })}
                  rows={2}
                  placeholder="中试报告的编号与存放说明"
                  aria-label="中试报告说明"
                />
              </FormField>
            </div>
          </FormSection>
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
                  <span className="text-[12px] font-normal text-muted-foreground">
                    中试 {formatDate(detail.pilotDate)}
                  </span>
                </DialogTitle>
                <DialogDescription>{detail.projectName ?? '未关联项目'}</DialogDescription>
              </DialogHeader>
              <FieldList
                items={[
                  { label: '参与人', value: detail.participants },
                  { label: '方案版本', value: detail.solutionVersion, mono: true },
                  { label: '生产规模', value: detail.scale },
                  { label: '设备', value: detail.equipment },
                  { label: '产出批次', value: detail.outputBatch, mono: true },
                  { label: '性能检测结果', value: detail.performanceResult },
                  { label: '关键工艺', value: detail.keyProcess, span: 2 },
                  { label: '判定条件', value: detail.criteria, span: 2 },
                  { label: '现场工艺记录', value: detail.processRecord, span: 2 },
                  { label: '异常', value: detail.anomaly },
                  { label: '修正措施', value: detail.corrective },
                  { label: '与实验室结果比较', value: detail.labComparison, span: 2 },
                  { label: '中试报告说明', value: detail.reportNote, span: 2 },
                ]}
              />
              <div className="border-t border-border pt-3">
                <FileManager
                  ownerType="pilot"
                  ownerId={detail.id}
                  projectId={detail.projectId}
                  ownerLabel={detail.code}
                  defaultCategory="pilot"
                  title="中试报告与现场资料"
                  emptyHint="上传中试报告、现场照片与工艺记录表。"
                />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PilotTab;
