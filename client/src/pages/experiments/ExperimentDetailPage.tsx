import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Copy,
  GitCompare,
  PencilLine,
  Send,
  TrendingUp,
} from 'lucide-react';
import {
  EXPERIMENT_DATA_SOURCE_LABELS,
  EXPERIMENT_STATUS_LABELS,
  PROJECT_STAGE_LABELS,
  TARGET_RESULT_LABELS,
  type ExperimentMetricField,
} from '@shared/api.interface';
import {
  fetchExperiment,
  fetchExperimentRevisions,
  fetchTrend,
  submitExperiment,
} from '@client/src/api/lab';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import FieldList from '@client/src/components/common/FieldList';
import FileManager from '@client/src/components/common/FileManager';
import { StatusPill, stageTone, targetTone } from '@client/src/components/common/StatusPill';
import MetricValueTable from './components/MetricValueTable';
import RevisionHistory from './components/RevisionHistory';
import RevisionDialog from './components/RevisionDialog';
import DiffDialog from './components/DiffDialog';
import TrendBars from './components/TrendBars';
import { formatDate } from './components/experimentUtils';

const DetailSkeleton = () => (
  <div className="space-y-5">
    <Skeleton className="h-7 w-1/3" />
    <Skeleton className="h-10 w-full" />
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  </div>
);

const ExperimentDetailPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [diffOpen, setDiffOpen] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [metricKey, setMetricKey] = useState('');

  const experimentQuery = useQuery({
    queryKey: ['experiment', id],
    queryFn: () => fetchExperiment(id),
    enabled: !!id,
    retry: false,
  });
  const experiment = experimentQuery.data;

  const revisionsQuery = useQuery({
    queryKey: ['experiment-revisions', id],
    queryFn: () => fetchExperimentRevisions(id),
    enabled: !!id,
    retry: false,
  });

  const parentId = experiment?.parentExperimentId ?? null;
  const parentQuery = useQuery({
    queryKey: ['experiment', parentId ?? 'none'],
    queryFn: () => fetchExperiment(parentId ?? ''),
    enabled: !!parentId,
    retry: false,
  });

  const numericFields = useMemo<ExperimentMetricField[]>(
    () => (experiment?.templateFields ?? []).filter((field) => field.type === 'number' && !!field.key),
    [experiment],
  );

  useEffect(() => {
    if (numericFields.length === 0) {
      setMetricKey('');
      return;
    }
    if (!numericFields.some((field) => field.key === metricKey)) {
      setMetricKey(numericFields[0].key);
    }
  }, [numericFields, metricKey]);

  const trendProjectId = experiment?.projectId ?? '';
  const trendQuery = useQuery({
    queryKey: ['experiment-trend', trendProjectId, metricKey],
    queryFn: () => fetchTrend(trendProjectId, metricKey),
    enabled: !!trendProjectId && !!metricKey,
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: () => submitExperiment(id),
    retry: false,
    onSuccess: async () => {
      toast.success('实验已提交，记录正式生效');
      await queryClient.invalidateQueries({ queryKey: ['experiment', id] });
      await queryClient.invalidateQueries({ queryKey: ['experiments'] });
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '提交失败')),
  });

  if (experimentQuery.isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader title="实验详情" description="正在载入实验数据、指标与修订记录…" />
        <DetailSkeleton />
      </div>
    );
  }

  if (experimentQuery.isError || !experiment) {
    return (
      <div className="space-y-5">
        <PageHeader title="实验详情" description="实验记录加载失败。" />
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border px-4 py-14">
          <p className="text-[12px] text-muted-foreground">未能加载该实验记录，可能已被删除或暂不可用。</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => void experimentQuery.refetch()}>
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

  const parent = parentQuery.data ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={experiment.title}
        eyebrow={`实验记录 ${experiment.code}`}
        description={`${experiment.projectName ?? '未关联项目'} · 发生日期 ${formatDate(
          experiment.occurredAt,
        )} · 版本 v${experiment.version}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/experiments">
                <ArrowLeft className="size-4" />
                返回
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/experiments/new?from=${experiment.id}`)}
            >
              <Copy className="size-3.5" />
              复制迭代
            </Button>
            {experiment.status === 'submitted' ? (
              <Button size="sm" variant="outline" onClick={() => setRevisionOpen(true)}>
                <PencilLine className="size-3.5" />
                修订
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={submitMutation.isPending}
                onClick={() => submitMutation.mutate()}
              >
                <Send className="size-3.5" />
                {submitMutation.isPending ? '提交中…' : '提交实验'}
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-border bg-card px-4 py-2.5 text-[12px]">
        <span className="doc-code">{experiment.code}</span>
        <StatusPill tone={experiment.status === 'submitted' ? 'progress' : 'neutral'}>
          {EXPERIMENT_STATUS_LABELS[experiment.status]}
        </StatusPill>
        <span className="tnum text-muted-foreground">v{experiment.version}</span>
        <Link
          to={`/projects/${experiment.projectId}`}
          className="truncate text-primary underline-offset-2 hover:underline"
        >
          {experiment.projectName ?? '所属项目'}
        </Link>
        <span className="text-muted-foreground">
          实验人 <span className="text-foreground">{experiment.experimenterName ?? '—'}</span>
        </span>
        <span className="tnum text-muted-foreground">
          发生日期 <span className="text-foreground">{formatDate(experiment.occurredAt)}</span>
        </span>
        <StatusPill tone={stageTone(experiment.stage)} dot={false}>
          {PROJECT_STAGE_LABELS[experiment.stage]}
        </StatusPill>
        <span className="text-muted-foreground">
          数据来源{' '}
          <span className="text-foreground">
            {EXPERIMENT_DATA_SOURCE_LABELS[experiment.dataSource]}
          </span>
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <SectionCard
            title="指标数据"
            description="数值、来源与判定规则按实验模板字段逐项记录。"
          >
            <MetricValueTable fields={experiment.templateFields} />
          </SectionCard>

          <SectionCard title="观察与计算" description="原始记录与计算结果分开留存，便于复核。">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="text-[11px] text-muted-foreground">原始观察数据</div>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground">
                  {experiment.observations || '—'}
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] text-muted-foreground">计算结果</div>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground">
                  {experiment.calculated || '—'}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="实验结论"
            description="失败或终止实验同样保留原因与改进措施。"
            actions={
              <StatusPill tone={targetTone(experiment.reachedTarget)}>
                {TARGET_RESULT_LABELS[experiment.reachedTarget]}
              </StatusPill>
            }
          >
            <div className="space-y-3">
              <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground">
                {experiment.conclusion || '尚未填写结论。'}
              </p>
              <FieldList
                columns={2}
                items={[
                  { label: '失败原因', value: experiment.failureReason },
                  { label: '异常现象', value: experiment.anomaly },
                  { label: '拟改进措施', value: experiment.improvement, span: 2 },
                ]}
              />
            </div>
          </SectionCard>

          {parentId ? (
            <SectionCard
              title="父实验关联"
              description="本记录由上一实验复制迭代产生，可对比两版差异。"
              actions={
                <Button size="sm" variant="outline" onClick={() => setDiffOpen(true)}>
                  <GitCompare className="size-3.5" />
                  查看差异
                </Button>
              }
            >
              {parentQuery.isLoading ? (
                <Skeleton className="h-9 w-2/3" />
              ) : parent ? (
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="doc-code">{parent.code}</span>
                  <Link
                    to={`/experiments/${parent.id}`}
                    className="max-w-[320px] truncate text-primary underline-offset-2 hover:underline"
                  >
                    {parent.title}
                  </Link>
                  <StatusPill tone={parent.status === 'submitted' ? 'progress' : 'neutral'}>
                    {parent.status === 'submitted' ? '已提交' : '草稿'}
                  </StatusPill>
                  <span className="tnum text-muted-foreground">
                    发生日期 {formatDate(parent.occurredAt)}
                  </span>
                </div>
              ) : (
                <p className="text-[12px] text-muted-foreground">
                  父实验记录暂不可见，可稍后重试。
                </p>
              )}
            </SectionCard>
          ) : null}
        </div>

        <div className="space-y-4">
          <SectionCard title="基础信息">
            <FieldList
              columns={1}
              items={[
                { label: '研发阶段', value: PROJECT_STAGE_LABELS[experiment.stage] },
                { label: '实验人', value: experiment.experimenterName },
                { label: '发生日期', value: formatDate(experiment.occurredAt), mono: true },
                { label: '实验地点', value: experiment.location },
                { label: '实验目的', value: experiment.purpose },
                { label: '数据来源', value: EXPERIMENT_DATA_SOURCE_LABELS[experiment.dataSource] },
                {
                  label: '提交时间',
                  value: experiment.submittedAt ? experiment.submittedAt.slice(0, 16).replace('T', ' ') : null,
                  mono: true,
                },
                {
                  label: '最近更新',
                  value: experiment.updatedAt.slice(0, 16).replace('T', ' '),
                  mono: true,
                },
              ]}
            />
          </SectionCard>

          <SectionCard title="模板与方案">
            <FieldList
              columns={1}
              items={[
                { label: '实验模板', value: experiment.templateName },
                {
                  label: '模板版本',
                  value: experiment.templateVersion ? `v${experiment.templateVersion}` : null,
                  mono: true,
                },
                { label: '技术方案版本', value: experiment.solutionVersion },
                { label: '原料批次', value: experiment.materialBatch, mono: true },
                { label: '批次号', value: experiment.batchNo, mono: true },
              ]}
            />
          </SectionCard>

          <SectionCard title="样品编号">
            {experiment.sampleCodes.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">本实验未登记样品编号。</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {experiment.sampleCodes.map((code) => (
                  <span key={code} className="doc-code">
                    {code}
                  </span>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard>
            <FileManager
              ownerType="experiment"
              ownerId={experiment.id}
              projectId={experiment.projectId}
              ownerLabel={experiment.code}
              defaultCategory="experiment"
              title="实验附件"
              emptyHint="该实验尚未上传原始记录、图谱或检测报告，可批量上传后按类别整理。"
            />
          </SectionCard>

          <SectionCard title="修订历史" description="每次修订保留旧版本快照，点击展开查看关键字段。">
            <RevisionHistory
              revisions={revisionsQuery.data ?? []}
              isLoading={revisionsQuery.isLoading}
              isError={revisionsQuery.isError}
              onRetry={() => void revisionsQuery.refetch()}
            />
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="指标趋势（近 5 次）"
        description="按该实验所属项目与模板数值指标，查看最近 5 次已提交实验的数值变化。"
        actions={
          numericFields.length > 0 ? (
            <Select value={metricKey || undefined} onValueChange={setMetricKey}>
              <SelectTrigger className="h-8 w-[220px] text-[12px]">
                <SelectValue placeholder="选择指标" />
              </SelectTrigger>
              <SelectContent>
                {numericFields.map((field) => (
                  <SelectItem key={field.key} value={field.key}>
                    {field.label}
                    {field.unit ? (
                      <span className="tnum ml-1 text-[11px] text-muted-foreground">
                        {field.unit}
                      </span>
                    ) : null}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <StatusPill tone="neutral" dot={false}>
              <TrendingUp className="size-3" />
              无数值指标
            </StatusPill>
          )
        }
      >
        {numericFields.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-6 text-center text-[12px] text-muted-foreground">
            该实验未使用实验模板或模板中没有数值型指标，无法绘制趋势。可在新建实验时选择带数值字段的模板。
          </p>
        ) : trendQuery.isError ? (
          <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-border px-4 py-8">
            <p className="text-[12px] text-muted-foreground">趋势数据加载失败。</p>
            <Button size="sm" variant="outline" onClick={() => void trendQuery.refetch()}>
              重新加载
            </Button>
          </div>
        ) : (
          <TrendBars
            points={trendQuery.data?.points ?? []}
            unit={trendQuery.data?.unit ?? null}
            isLoading={trendQuery.isLoading}
            limit={5}
            emptyHint="该项目暂无已提交且填有该指标数值的实验记录。提交后可在此对比近 5 次趋势。"
          />
        )}
      </SectionCard>

      <RevisionDialog
        experiment={experiment}
        open={revisionOpen}
        onOpenChange={setRevisionOpen}
      />

      <DiffDialog
        open={diffOpen}
        onOpenChange={setDiffOpen}
        baseId={parentId}
        targetId={experiment.id}
      />
    </div>
  );
};

export default ExperimentDetailPage;
