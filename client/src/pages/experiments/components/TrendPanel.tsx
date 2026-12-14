import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTrend } from '@client/src/api/lab';
import { Button } from '@client/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import TrendBars from './TrendBars';
import type { MetricOption } from './experimentUtils';

interface TrendPanelProps {
  projectId: string;
  onProjectChange: (projectId: string) => void;
  metricOptions: MetricOption[];
}

const TrendPanel = ({ projectId, onProjectChange, metricOptions }: TrendPanelProps) => {
  const [metricKey, setMetricKey] = useState('');

  useEffect(() => {
    const exists = metricOptions.some((option) => option.key === metricKey);
    if (!exists) setMetricKey(metricOptions[0]?.key ?? '');
  }, [metricKey, metricOptions]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['experiment-trend', projectId, metricKey],
    queryFn: () => fetchTrend(projectId, metricKey),
    enabled: !!projectId && !!metricKey,
    retry: false,
  });

  const selectedOption = useMemo(
    () => metricOptions.find((option) => option.key === metricKey) ?? null,
    [metricOptions, metricKey],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ProjectSelect
          value={projectId || null}
          onChange={onProjectChange}
          placeholder="选择对比项目"
          className="h-8 w-[248px] text-[12px]"
        />
        <Select
          value={metricKey || undefined}
          onValueChange={setMetricKey}
          disabled={metricOptions.length === 0}
        >
          <SelectTrigger className="h-8 w-[240px] text-[12px]">
            <SelectValue placeholder={metricOptions.length === 0 ? '暂无可用指标' : '选择指标'} />
          </SelectTrigger>
          <SelectContent>
            {metricOptions.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.label}
                {option.unit ? (
                  <span className="tnum ml-1 text-[11px] text-muted-foreground">{option.unit}</span>
                ) : null}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {data ? (
          <span className="tnum text-[11px] text-muted-foreground">
            已提交实验 {data.points.length} 个数据点
          </span>
        ) : null}
      </div>

      {!projectId ? (
        <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-6 text-center text-[12px] text-muted-foreground">
          选择项目后，可按模板指标查看该项目已提交实验的数值走势。
        </p>
      ) : metricOptions.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-6 text-center text-[12px] text-muted-foreground">
          当前列表中还没有带数值指标的实验记录。先按模板录入指标并提交后可在此对比。
        </p>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-border px-4 py-8">
          <p className="text-[12px] text-muted-foreground">趋势数据加载失败。</p>
          <Button size="sm" variant="outline" className="h-7" onClick={() => void refetch()}>
            重新加载
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {selectedOption ? (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span className="text-foreground">{selectedOption.label}</span>
              {data?.unit || selectedOption.unit ? (
                <span className="tnum">单位 {data?.unit ?? selectedOption.unit}</span>
              ) : null}
              <span>按发生日期排列，悬停查看实验编号、样品与方案版本</span>
            </div>
          ) : null}
          <TrendBars
            points={data?.points ?? []}
            unit={data?.unit ?? selectedOption?.unit ?? null}
            isLoading={isLoading}
            emptyHint="该项目暂无已提交且填有该指标数值的实验记录。提交实验后可在此对比。"
          />
        </div>
      )}
    </div>
  );
};

export default TrendPanel;
