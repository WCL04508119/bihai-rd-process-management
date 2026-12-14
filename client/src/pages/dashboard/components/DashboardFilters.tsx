import {
  DEPARTMENTS,
  PROJECT_DOMAINS,
  PROJECT_DOMAIN_LABELS,
  PROJECT_FLOW_TYPES,
  PROJECT_FLOW_TYPE_LABELS,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  isProjectDomain,
  isProjectFlowType,
  isProjectStatus,
  type DashboardQuery,
  type ProjectDomain,
  type ProjectFlowType,
  type ProjectStatus,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';

interface DashboardFiltersProps {
  value: DashboardQuery;
  onChange: (patch: Partial<DashboardQuery>) => void;
}

const ALL_VALUE = 'all';

const currentYear: number = new Date().getFullYear();
const YEAR_OPTIONS: number[] = Array.from({ length: 5 }, (_, index: number) => currentYear - index);

const DashboardFilters = ({ value, onChange }: DashboardFiltersProps) => {
  const handleReset = () => onChange({
    department: undefined,
    domain: undefined,
    flowType: undefined,
    status: undefined,
    year: undefined,
  });

  return (
    <section className="rounded-md border border-border bg-card px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          筛选范围
        </div>
        <Button variant="ghost" size="sm" className="text-[12px]" onClick={handleReset}>
          重置筛选
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="space-y-1.5">
          <div className="text-[11px] leading-4 text-muted-foreground">部门</div>
          <Select
            value={value.department ?? ALL_VALUE}
            onValueChange={(next: string) =>
              onChange({ department: next === ALL_VALUE ? undefined : next })
            }
          >
            <SelectTrigger className="h-9 w-full" aria-label="部门">
              <SelectValue placeholder="全部部门" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>全部部门</SelectItem>
              {DEPARTMENTS.map((department: string) => (
                <SelectItem key={department} value={department}>
                  {department}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] leading-4 text-muted-foreground">领域</div>
          <Select
            value={value.domain ?? ALL_VALUE}
            onValueChange={(next: string) =>
              onChange({ domain: isProjectDomain(next) ? next : undefined })
            }
          >
            <SelectTrigger className="h-9 w-full" aria-label="领域">
              <SelectValue placeholder="全部领域" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>全部领域</SelectItem>
              {PROJECT_DOMAINS.map((domain: ProjectDomain) => (
                <SelectItem key={domain} value={domain}>
                  {PROJECT_DOMAIN_LABELS[domain]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] leading-4 text-muted-foreground">项目来源</div>
          <Select
            value={value.flowType ?? ALL_VALUE}
            onValueChange={(next: string) =>
              onChange({ flowType: isProjectFlowType(next) ? next : undefined })
            }
          >
            <SelectTrigger className="h-9 w-full" aria-label="项目来源">
              <SelectValue placeholder="全部来源" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>全部来源</SelectItem>
              {PROJECT_FLOW_TYPES.map((flowType: ProjectFlowType) => (
                <SelectItem key={flowType} value={flowType}>
                  {PROJECT_FLOW_TYPE_LABELS[flowType]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] leading-4 text-muted-foreground">状态</div>
          <Select
            value={value.status ?? ALL_VALUE}
            onValueChange={(next: string) =>
              onChange({ status: isProjectStatus(next) ? next : undefined })
            }
          >
            <SelectTrigger className="h-9 w-full" aria-label="状态">
              <SelectValue placeholder="全部状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>全部状态</SelectItem>
              {PROJECT_STATUSES.map((status: ProjectStatus) => (
                <SelectItem key={status} value={status}>
                  {PROJECT_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] leading-4 text-muted-foreground">年度</div>
          <Select
            value={value.year === undefined ? ALL_VALUE : String(value.year)}
            onValueChange={(next: string) =>
              onChange({ year: next === ALL_VALUE ? undefined : Number(next) })
            }
          >
            <SelectTrigger className="h-9 w-full" aria-label="年度">
              <SelectValue placeholder="全部年度" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>全部年度</SelectItem>
              {YEAR_OPTIONS.map((year: number) => (
                <SelectItem key={year} value={String(year)}>
                  {year} 年
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  );
};

export default DashboardFilters;
