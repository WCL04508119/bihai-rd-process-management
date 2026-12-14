import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  QUALIFIED_RESULT_LABELS,
  SAMPLE_EVENT_LABELS,
  SAMPLE_EVENT_TYPES,
  SAMPLE_STATUS_LABELS,
  TARGET_RESULT_LABELS,
  type CreateSampleEventRequest,
  type SampleDetail,
  type SampleEventType,
  type SampleTraceItem,
} from '@shared/api.interface';
import { createSampleEvent, fetchSampleDetail } from '@client/src/api/lab';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Textarea } from '@client/src/components/ui/textarea';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { StatusPill, type Tone } from '@client/src/components/common/StatusPill';
import DateField from '@client/src/components/common/DateField';
import { ErrorState, FormField, formatDate, formatDateTime } from '@client/src/pages/testing/components/shared';

interface SampleTraceDialogProps {
  sampleId: string | null;
  onClose: () => void;
}

const sampleTone = (status: string): Tone => {
  if (status === 'stored') return 'success';
  if (status === 'sent' || status === 'received') return 'progress';
  if (status === 'disposed') return 'neutral';
  return 'neutral';
};

const traceLabel = (type: string): string => {
  if (type === 'experiment') return '实验记录';
  if (type === 'validation') return '内部验证';
  if (type === 'pilot') return '中试';
  if (type === 'inspection') return '第三方检测';
  if (type === 'application') return '现场应用';
  if (type.startsWith('event:')) {
    const key = type.slice('event:'.length);
    return (SAMPLE_EVENT_TYPES as readonly string[]).includes(key)
      ? SAMPLE_EVENT_LABELS[key as SampleEventType]
      : '流转登记';
  }
  return '记录';
};

const traceTone = (type: string): Tone => {
  if (type === 'experiment' || type === 'validation') return 'progress';
  if (type === 'pilot') return 'warning';
  if (type === 'inspection') return 'highlight';
  if (type === 'application') return 'success';
  return 'neutral';
};

const traceLink = (item: SampleTraceItem, projectId: string): string | null => {
  if (!item.linkId) return null;
  if (item.linkType === 'experiment') return `/experiments/${item.linkId}`;
  if (item.linkType === 'validation' || item.type === 'validation') {
    return `/testing?tab=validation&projectId=${projectId}`;
  }
  if (item.linkType === 'pilot' || item.type === 'pilot') {
    return `/testing?tab=pilot&projectId=${projectId}`;
  }
  if (item.linkType === 'inspection' || item.type === 'inspection') {
    return `/testing?tab=inspection&projectId=${projectId}`;
  }
  if (item.linkType === 'application' || item.type === 'application') {
    return `/testing?tab=application&projectId=${projectId}`;
  }
  return null;
};

interface MiniTableProps {
  headers: string[];
  rows: { key: string; cells: ReactNode[] }[];
}

const MiniTable = ({ headers, rows }: MiniTableProps) => (
  <div className="overflow-x-auto rounded-md border border-border">
    <table className="w-full text-[12px]">
      <thead>
        <tr className="border-b border-border bg-muted/60 text-left text-muted-foreground">
          {headers.map((header: string) => (
            <th key={header} className="px-3 py-1.5 font-medium whitespace-nowrap">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-b border-border last:border-0 hover:bg-muted/50">
            {row.cells.map((cell: ReactNode, index: number) => (
              <td key={`${row.key}-${index}`} className="px-3 py-1.5 whitespace-nowrap">
                {cell ?? '—'}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

interface EventFormState {
  eventType: SampleEventType;
  occurredAt: string;
  actorName: string;
  detail: string;
  relatedLabel: string;
}

const EMPTY_EVENT: EventFormState = {
  eventType: 'send',
  occurredAt: '',
  actorName: '',
  detail: '',
  relatedLabel: '',
};

const SampleTraceDialog = ({ sampleId, onClose }: SampleTraceDialogProps) => {
  const queryClient = useQueryClient();
  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_EVENT);
  const [eventError, setEventError] = useState<string | null>(null);

  useEffect(() => {
    setEventForm(EMPTY_EVENT);
    setEventError(null);
  }, [sampleId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sample', sampleId ?? ''],
    queryFn: () => fetchSampleDetail(sampleId ?? ''),
    enabled: sampleId !== null,
  });

  const detail: SampleDetail | undefined = data;

  const sortedTrace: SampleTraceItem[] = useMemo(() => {
    if (!detail) return [];
    return detail.trace;
  }, [detail]);

  const eventMutation = useMutation({
    mutationFn: () => {
      const body: CreateSampleEventRequest = {
        eventType: eventForm.eventType,
        occurredAt: eventForm.occurredAt === '' ? undefined : eventForm.occurredAt,
        actorName: eventForm.actorName.trim() === '' ? undefined : eventForm.actorName.trim(),
        detail: eventForm.detail.trim() === '' ? undefined : eventForm.detail.trim(),
        relatedLabel:
          eventForm.relatedLabel.trim() === '' ? undefined : eventForm.relatedLabel.trim(),
      };
      return createSampleEvent(sampleId ?? '', body);
    },
    retry: false,
    onSuccess: async () => {
      toast.success('流转事件已登记');
      setEventForm(EMPTY_EVENT);
      setEventError(null);
      await queryClient.invalidateQueries({ queryKey: ['sample', sampleId ?? ''] });
      await queryClient.invalidateQueries({ queryKey: ['samples'] });
    },
    onError: (error: unknown) => {
      setEventError(getApiErrorMessage(error, '登记失败，请稍后重试'));
      toast.error(getApiErrorMessage(error, '登记失败'));
    },
  });

  const submitEvent = () => {
    if (eventForm.detail.trim() === '' && eventForm.relatedLabel.trim() === '') {
      setEventError('请填写流转说明或关联对象标签');
      return;
    }
    setEventError(null);
    eventMutation.mutate();
  };

  return (
    <Dialog
      open={sampleId !== null}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {isLoading || !detail ? (
              <Skeleton className="h-5 w-40" />
            ) : (
              <>
                <span className="tnum text-[16px]">{detail.code}</span>
                <StatusPill tone={sampleTone(detail.status)}>
                  {SAMPLE_STATUS_LABELS[detail.status]}
                </StatusPill>
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {detail
              ? `${detail.name} · ${detail.projectName ?? '未关联项目'} · 批次 ${detail.batchNo ?? '—'}`
              : '正在读取样品档案…'}
          </DialogDescription>
        </DialogHeader>

        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading || !detail ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <div className="space-y-5">
            <section className="space-y-2.5">
              <h3 className="text-[13px] font-medium text-foreground">全链路时间线</h3>
              {sortedTrace.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-3 py-4 text-[12px] text-muted-foreground">
                  尚未产生流转记录，可在下方登记送样、接收、保存等事件。
                </p>
              ) : (
                <ol className="space-y-3 border-l border-border pl-4">
                  {sortedTrace.map((item: SampleTraceItem, index: number) => {
                    const link = traceLink(item, detail.projectId);
                    const isLast = index === sortedTrace.length - 1;
                    return (
                      <li key={`${item.type}-${item.id}`} className="relative">
                        <span
                          className={`absolute top-1.5 -left-[21px] size-2 rounded-full border ${
                            isLast ? 'border-highlight bg-highlight' : 'border-border bg-card'
                          }`}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill tone={traceTone(item.type)} dot={false}>
                            {traceLabel(item.type)}
                          </StatusPill>
                          <span className="text-[12px] font-medium text-foreground">
                            {item.label}
                          </span>
                          <span className="tnum text-[11px] text-muted-foreground">
                            {formatDate(item.occurredAt)}
                          </span>
                          {link ? (
                            <Link
                              to={link}
                              className="text-[11px] text-primary underline-offset-2 hover:underline"
                            >
                              查看记录
                            </Link>
                          ) : null}
                        </div>
                        {item.description ? (
                          <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-[13px] font-medium text-foreground">分组清单</h3>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-medium text-foreground">关联实验</span>
                    <span className="tnum text-[11px] text-muted-foreground">
                      {detail.relatedExperiments.length} 条
                    </span>
                  </div>
                  {detail.relatedExperiments.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">暂无使用该样品编号的实验记录。</p>
                  ) : (
                    <MiniTable
                      headers={['编号', '标题', '实验日期', '目标达成']}
                      rows={detail.relatedExperiments.map((item) => ({
                        key: item.id,
                        cells: [
                          <span key="code" className="doc-code">
                            {item.code}
                          </span>,
                          <span key="title" className="text-foreground">
                            {item.title}
                          </span>,
                          <span key="date" className="tnum">
                            {formatDate(item.occurredAt)}
                          </span>,
                          TARGET_RESULT_LABELS[item.reachedTarget],
                        ],
                      }))}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-medium text-foreground">内部验证</span>
                    <span className="tnum text-[11px] text-muted-foreground">
                      {detail.relatedValidations.length} 条
                    </span>
                  </div>
                  {detail.relatedValidations.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">暂无引用该样品编号的验证记录。</p>
                  ) : (
                    <MiniTable
                      headers={['编号', '检测方法', '检测日期', '结论']}
                      rows={detail.relatedValidations.map((item) => ({
                        key: item.id,
                        cells: [
                          <span key="code" className="doc-code">
                            {item.code}
                          </span>,
                          item.method ?? '—',
                          <span key="date" className="tnum">
                            {formatDate(item.testedAt)}
                          </span>,
                          QUALIFIED_RESULT_LABELS[item.qualified],
                        ],
                      }))}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-medium text-foreground">中试</span>
                    <span className="tnum text-[11px] text-muted-foreground">
                      {detail.relatedPilots.length} 条
                    </span>
                  </div>
                  {detail.relatedPilots.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">该项目暂无中试记录。</p>
                  ) : (
                    <MiniTable
                      headers={['编号', '中试日期', '生产规模', '产出批次']}
                      rows={detail.relatedPilots.map((item) => ({
                        key: item.id,
                        cells: [
                          <span key="code" className="doc-code">
                            {item.code}
                          </span>,
                          <span key="date" className="tnum">
                            {formatDate(item.pilotDate)}
                          </span>,
                          item.scale ?? '—',
                          <span key="batch" className="tnum">
                            {item.outputBatch ?? '—'}
                          </span>,
                        ],
                      }))}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-medium text-foreground">送检</span>
                    <span className="tnum text-[11px] text-muted-foreground">
                      {detail.relatedInspections.length} 条
                    </span>
                  </div>
                  {detail.relatedInspections.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">暂无引用该样品编号的送检记录。</p>
                  ) : (
                    <MiniTable
                      headers={['编号', '送检机构', '送样时间', '结论']}
                      rows={detail.relatedInspections.map((item) => ({
                        key: item.id,
                        cells: [
                          <span key="code" className="doc-code">
                            {item.code}
                          </span>,
                          item.agency,
                          <span key="date" className="tnum">
                            {formatDate(item.sentAt)}
                          </span>,
                          QUALIFIED_RESULT_LABELS[item.conclusion],
                        ],
                      }))}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-medium text-foreground">现场应用</span>
                    <span className="tnum text-[11px] text-muted-foreground">
                      {detail.relatedApplications.length} 条
                    </span>
                  </div>
                  {detail.relatedApplications.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">暂无引用该样品编号的现场应用。</p>
                  ) : (
                    <MiniTable
                      headers={['编号', '客户', '应用日期', '应用案例']}
                      rows={detail.relatedApplications.map((item) => ({
                        key: item.id,
                        cells: [
                          <span key="code" className="doc-code">
                            {item.code}
                          </span>,
                          item.customer,
                          <span key="date" className="tnum">
                            {formatDate(item.appliedAt)}
                          </span>,
                          item.isCase ? '已形成' : '未形成',
                        ],
                      }))}
                    />
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-3 rounded-md border border-border bg-muted/30 p-3.5">
              <div className="flex items-center gap-2">
                <Send className="size-3.5 text-muted-foreground" />
                <h3 className="text-[13px] font-medium text-foreground">登记流转</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="事件类型">
                  <Select
                    value={eventForm.eventType}
                    onValueChange={(value: string) =>
                      setEventForm((prev: EventFormState) => ({
                        ...prev,
                        eventType: (SAMPLE_EVENT_TYPES as readonly string[]).includes(value)
                          ? (value as SampleEventType)
                          : 'send',
                      }))
                    }
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue placeholder="选择流转类型" />
                    </SelectTrigger>
                    <SelectContent>
                      {SAMPLE_EVENT_TYPES.map((value: SampleEventType) => (
                        <SelectItem key={value} value={value}>
                          {SAMPLE_EVENT_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label="发生日期">
                  <DateField
                    value={eventForm.occurredAt === '' ? null : eventForm.occurredAt}
                    onChange={(value) =>
                      setEventForm((prev: EventFormState) => ({
                        ...prev,
                        occurredAt: value ?? '',
                      }))
                    }
                  />
                </FormField>
                <FormField label="经办人">
                  <Input
                    value={eventForm.actorName}
                    onChange={(event) =>
                      setEventForm((prev: EventFormState) => ({
                        ...prev,
                        actorName: event.target.value,
                      }))
                    }
                    placeholder="填写经办人姓名"
                    aria-label="流转经办人"
                    className="h-9"
                  />
                </FormField>
                <FormField label="关联对象标签" hint="如检测报告编号或客户工程名称">
                  <Input
                    value={eventForm.relatedLabel}
                    onChange={(event) =>
                      setEventForm((prev: EventFormState) => ({
                        ...prev,
                        relatedLabel: event.target.value,
                      }))
                    }
                    placeholder="关联对象标签"
                    aria-label="关联对象标签"
                    className="h-9"
                  />
                </FormField>
                <FormField label="说明" className="sm:col-span-2">
                  <Textarea
                    value={eventForm.detail}
                    onChange={(event) =>
                      setEventForm((prev: EventFormState) => ({
                        ...prev,
                        detail: event.target.value,
                      }))
                    }
                    rows={2}
                    placeholder="记录交接方式、保存条件或处置结论"
                    aria-label="流转说明"
                  />
                </FormField>
              </div>
              {eventError ? (
                <p className="rounded-md border border-status-overdue/30 bg-status-overdue/10 px-3 py-2 text-[12px] text-status-overdue">
                  {eventError}
                </p>
              ) : null}
              <div className="flex items-center justify-between gap-2">
                <span className="tnum text-[11px] text-muted-foreground">
                  建档于 {formatDateTime(detail.createdAt)} · 共 {detail.eventCount} 条流转记录
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={submitEvent}
                  disabled={eventMutation.isPending}
                >
                  {eventMutation.isPending ? '登记中…' : '登记流转'}
                </Button>
              </div>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SampleTraceDialog;
