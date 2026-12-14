import type { ReactNode } from 'react';
import {
  DEPARTMENTS,
  PROJECT_DOMAINS,
  PROJECT_DOMAIN_LABELS,
  PROJECT_FLOW_TYPES,
  PROJECT_FLOW_TYPE_LABELS,
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  type ProjectDomain,
  type ProjectFlowType,
  type ProjectStage,
  type ProjectStatus,
} from '@shared/api.interface';
import SectionCard from '@client/src/components/common/SectionCard';
import DateField from '@client/src/components/common/DateField';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  COMPLETENESS_FILTERS,
  COMPLETENESS_FILTER_LABELS,
  type CompletenessFilter,
  type ProjectFilters,
} from './filters';

interface ProjectFilterBarProps {
  filters: ProjectFilters;
  keyword: string;
  onKeywordChange: (value: string) => void;
  onPatch: (patch: Partial<ProjectFilters>) => void;
  onReset: () => void;
}

const ALL_VALUE = 'all';

interface SelectFieldProps {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}

const SelectField = ({
  label,
  value,
  placeholder,
  onChange,
  children,
  className = '',
}: SelectFieldProps) => (
  <div className={`space-y-1.5 ${className}`}>
    <div className="text-[11px] leading-4 text-muted-foreground">{label}</div>
    <Select value={value || ALL_VALUE} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-full" aria-label={label}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  </div>
);

const ProjectFilterBar = ({
  filters,
  keyword,
  onKeywordChange,
  onPatch,
  onReset,
}: ProjectFilterBarProps) => (
  <SectionCard
    title="检索条件"
    description="按编号、名称、产品、标签、部门、负责人、阶段、年度与资料完整度组合检索。"
    actions={
      <Button variant="ghost" size="sm" className="text-[12px]" onClick={onReset}>
        重置筛选
      </Button>
    }
  >
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="space-y-1.5">
        <div className="text-[11px] leading-4 text-muted-foreground">关键词</div>
        <Input
          className="h-9"
          aria-label="关键词"
          value={keyword}
          placeholder="项目编号 / 名称 / 产品 / 标签"
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </div>

      <SelectField
        label="部门"
        value={filters.department}
        placeholder="全部部门"
        onChange={(value: string) =>
          onPatch({ department: value === ALL_VALUE ? '' : value })
        }
      >
        <SelectItem value={ALL_VALUE}>全部部门</SelectItem>
        {DEPARTMENTS.map((department: string) => (
          <SelectItem key={department} value={department}>
            {department}
          </SelectItem>
        ))}
      </SelectField>

      <SelectField
        label="领域"
        value={filters.domain}
        placeholder="全部领域"
        onChange={(value: string) => onPatch({ domain: value === ALL_VALUE ? '' : value })}
      >
        <SelectItem value={ALL_VALUE}>全部领域</SelectItem>
        {PROJECT_DOMAINS.map((domain: ProjectDomain) => (
          <SelectItem key={domain} value={domain}>
            {PROJECT_DOMAIN_LABELS[domain]}
          </SelectItem>
        ))}
      </SelectField>

      <SelectField
        label="项目来源"
        value={filters.flowType}
        placeholder="全部来源"
        onChange={(value: string) => onPatch({ flowType: value === ALL_VALUE ? '' : value })}
      >
        <SelectItem value={ALL_VALUE}>全部来源</SelectItem>
        {PROJECT_FLOW_TYPES.map((flowType: ProjectFlowType) => (
          <SelectItem key={flowType} value={flowType}>
            {PROJECT_FLOW_TYPE_LABELS[flowType]}
          </SelectItem>
        ))}
      </SelectField>

      <SelectField
        label="阶段"
        value={filters.stage}
        placeholder="全部阶段"
        onChange={(value: string) => onPatch({ stage: value === ALL_VALUE ? '' : value })}
      >
        <SelectItem value={ALL_VALUE}>全部阶段</SelectItem>
        {PROJECT_STAGES.map((stage: ProjectStage) => (
          <SelectItem key={stage} value={stage}>
            {PROJECT_STAGE_LABELS[stage]}
          </SelectItem>
        ))}
      </SelectField>

      <SelectField
        label="状态"
        value={filters.status}
        placeholder="全部状态"
        onChange={(value: string) => onPatch({ status: value === ALL_VALUE ? '' : value })}
      >
        <SelectItem value={ALL_VALUE}>全部状态</SelectItem>
        {PROJECT_STATUSES.map((status: ProjectStatus) => (
          <SelectItem key={status} value={status}>
            {PROJECT_STATUS_LABELS[status]}
          </SelectItem>
        ))}
      </SelectField>

      <div className="space-y-1.5">
        <div className="text-[11px] leading-4 text-muted-foreground">负责人</div>
        <AppUserSelect
          value={filters.ownerId ? filters.ownerId : null}
          onChange={(next: string | null) => onPatch({ ownerId: next ?? '' })}
          placeholder="全部负责人"
          clearable
          className="w-full"
        />
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] leading-4 text-muted-foreground">年度</div>
        <Input
          className="tnum h-9"
          type="number"
          inputMode="numeric"
          aria-label="年度"
          placeholder="如 2026"
          value={filters.year}
          onChange={(event) => onPatch({ year: event.target.value })}
        />
      </div>

      <SelectField
        label="资料完整度"
        value={filters.completeness}
        placeholder="全部"
        onChange={(value: string) =>
          onPatch({ completeness: value === ALL_VALUE ? '' : value })
        }
      >
        <SelectItem value={ALL_VALUE}>全部</SelectItem>
        {COMPLETENESS_FILTERS.map((value: CompletenessFilter) => (
          <SelectItem key={value} value={value}>
            {COMPLETENESS_FILTER_LABELS[value]}
          </SelectItem>
        ))}
      </SelectField>

      <div className="space-y-1.5 sm:col-span-2">
        <div className="text-[11px] leading-4 text-muted-foreground">导入日期</div>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <DateField
              value={filters.importedFrom || null}
              onChange={(value: string | null) => onPatch({ importedFrom: value ?? '' })}
              placeholder="开始日期"
            />
          </div>
          <span className="shrink-0 text-[12px] text-muted-foreground">至</span>
          <div className="min-w-0 flex-1">
            <DateField
              value={filters.importedTo || null}
              onChange={(value: string | null) => onPatch({ importedTo: value ?? '' })}
              placeholder="结束日期"
            />
          </div>
        </div>
      </div>
    </div>
  </SectionCard>
);

export default ProjectFilterBar;
