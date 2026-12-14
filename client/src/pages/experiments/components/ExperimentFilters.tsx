import { useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  EXPERIMENT_STATUSES,
  EXPERIMENT_STATUS_LABELS,
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  type ExperimentStatus,
  type ProjectStage,
} from '@shared/api.interface';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import DateField from '@client/src/components/common/DateField';
import ProjectSelect from '@client/src/components/common/ProjectSelect';

export interface ExperimentFilterState {
  keyword: string;
  projectId: string;
  status: '' | ExperimentStatus;
  stage: '' | ProjectStage;
  experimenterId: string;
  from: string | null;
  to: string | null;
}

export const EMPTY_EXPERIMENT_FILTERS: ExperimentFilterState = {
  keyword: '',
  projectId: '',
  status: '',
  stage: '',
  experimenterId: '',
  from: null,
  to: null,
};

interface ExperimentFiltersProps {
  value: ExperimentFilterState;
  onChange: (patch: Partial<ExperimentFilterState>) => void;
  onReset: () => void;
}

const ExperimentFilters = ({ value, onChange, onReset }: ExperimentFiltersProps) => {
  const [keywordInput, setKeywordInput] = useState(value.keyword);

  useEffect(() => {
    setKeywordInput(value.keyword);
  }, [value.keyword]);

  useEffect(() => {
    if (keywordInput === value.keyword) return;
    const timer = setTimeout(() => onChange({ keyword: keywordInput }), 400);
    return () => clearTimeout(timer);
  }, [keywordInput, value.keyword, onChange]);

  const activeCount = [
    value.keyword,
    value.projectId,
    value.status,
    value.stage,
    value.experimenterId,
    value.from,
    value.to,
  ].filter((item) => item !== '' && item !== null).length;

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="experiment-keyword" className="text-[11px] text-muted-foreground">
            关键词
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              id="experiment-keyword"
              className="h-9 pl-8 text-[13px]"
              placeholder="实验编号 / 标题 / 结论"
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">所属项目</Label>
          <ProjectSelect
            value={value.projectId || null}
            onChange={(next) => onChange({ projectId: next })}
            className="h-9 w-full text-[13px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">状态</Label>
          <Select
            value={value.status || 'all'}
            onValueChange={(next) => {
              const status = EXPERIMENT_STATUSES.find((item) => item === next);
              onChange({ status: status ?? '' });
            }}
          >
            <SelectTrigger className="h-9 w-full text-[13px]">
              <SelectValue placeholder="全部状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              {EXPERIMENT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {EXPERIMENT_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">研发阶段</Label>
          <Select
            value={value.stage || 'all'}
            onValueChange={(next) => {
              const stage = PROJECT_STAGES.find((item) => item === next);
              onChange({ stage: stage ?? '' });
            }}
          >
            <SelectTrigger className="h-9 w-full text-[13px]">
              <SelectValue placeholder="全部阶段" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部阶段</SelectItem>
              {PROJECT_STAGES.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {PROJECT_STAGE_LABELS[stage]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">实验人</Label>
          <AppUserSelect
            value={value.experimenterId || null}
            onChange={(next: string | null) => onChange({ experimenterId: next ?? '' })}
            placeholder="选择实验人"
            clearable
            className="w-full"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">发生日期（起）</Label>
          <DateField value={value.from} onChange={(next) => onChange({ from: next })} />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">发生日期（止）</Label>
          <DateField value={value.to} onChange={(next) => onChange({ to: next })} />
        </div>

        <div className="flex items-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 text-[12px] text-muted-foreground"
            onClick={onReset}
            disabled={activeCount === 0}
          >
            <RotateCcw className="size-3.5" />
            重置筛选
            {activeCount > 0 ? <span className="tnum">({activeCount})</span> : null}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ExperimentFilters;
