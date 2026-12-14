import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListChecks, Plus, RefreshCw } from 'lucide-react';
import {
  DEPARTMENTS,
  PLAN_STATUSES,
  PLAN_STATUS_LABELS,
  type PlanRecord,
} from '@shared/api.interface';
import { fetchPlans } from '@client/src/api/projects';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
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
import PlanStats from './components/PlanStats';
import PlansTable from './components/PlansTable';
import PlanFormDialog from './components/PlanFormDialog';
import LinkProjectDialog from './components/LinkProjectDialog';
import { buildFilterYears } from './components/planOptions';

const ALL = 'all';

const PlansPage = () => {
  const years = buildFilterYears();
  const [year, setYear] = useState<string>(String(years[0]));
  const [department, setDepartment] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [keywordInput, setKeywordInput] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PlanRecord | null>(null);
  const [linkTarget, setLinkTarget] = useState<PlanRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(keywordInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const query = useQuery({
    queryKey: ['plans', year, department, keyword],
    queryFn: () =>
      fetchPlans({
        year: year === ALL ? undefined : Number(year),
        department: department === ALL ? undefined : department,
        keyword: keyword || undefined,
      }),
  });

  const rows = useMemo(() => {
    const items = query.data?.items ?? [];
    if (status === ALL) return items;
    return items.filter((plan) => plan.status === status);
  }, [query.data, status]);

  const linkedCount = useMemo(
    () => rows.filter((plan) => plan.projectId !== null).length,
    [rows],
  );
  const inProgressCount = useMemo(
    () => rows.filter((plan) => plan.status === 'in_progress').length,
    [rows],
  );
  const doneCount = useMemo(
    () => rows.filter((plan) => plan.status === 'done').length,
    [rows],
  );

  const resetFilters = () => {
    setYear(String(years[0]));
    setDepartment(ALL);
    setStatus(ALL);
    setKeywordInput('');
    setKeyword('');
  };

  const hasFilter =
    year !== String(years[0]) || department !== ALL || status !== ALL || keyword !== '';

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (plan: PlanRecord) => {
    setEditing(plan);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="年度研发计划"
        description="按年度和部门登记研发课题，设置负责人与预计完成日期，并把课题关联到实际项目档案。"
        actions={
          <Button type="button" data-ai-section-type="button" onClick={openCreate}>
            <Plus className="size-4" />
            登记课题
          </Button>
        }
      />

      <div className="flex flex-wrap items-end gap-2 rounded-md border border-border bg-card p-3">
        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">计划年度</Label>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[120px]" aria-label="筛选计划年度">
              <SelectValue placeholder="年度" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部年度</SelectItem>
              {years.map((item) => (
                <SelectItem key={item} value={String(item)}>
                  {item} 年
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">部门</Label>
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger className="w-[150px]" aria-label="筛选部门">
              <SelectValue placeholder="部门" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部部门</SelectItem>
              {DEPARTMENTS.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="plan-keyword" className="text-[11px] text-muted-foreground">
            关键词
          </Label>
          <Input
            id="plan-keyword"
            value={keywordInput}
            placeholder="课题名称或目标"
            className="w-[220px]"
            onChange={(event) => setKeywordInput(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">状态</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[130px]" aria-label="筛选课题状态">
              <SelectValue placeholder="状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部状态</SelectItem>
              {PLAN_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {PLAN_STATUS_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto flex items-center gap-2 pb-0.5">
          {query.isFetching ? (
            <span className="text-[11px] text-muted-foreground">更新中…</span>
          ) : null}
          {hasFilter ? (
            <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
              重置筛选
            </Button>
          ) : null}
        </div>
      </div>

      <PlanStats
        planCount={rows.length}
        linkedCount={linkedCount}
        inProgressCount={inProgressCount}
        doneCount={doneCount}
      />

      <SectionCard
        title="课题清单"
        description={`共 ${rows.length} 条课题${
          year === ALL ? '（全部年度）' : `（${year} 年度）`
        }`}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void query.refetch()}
            aria-label="刷新课题清单"
          >
            <RefreshCw className="size-3.5" />
            刷新
          </Button>
        }
        bodyClassName="p-0"
      >
        {!query.isLoading && !query.isError && rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={ListChecks}
              title="该筛选条件下暂无研发课题"
              description="年度研发计划用于把 2027 年及后续年度的研发课题与实际项目关联，方便按年度盘点和跟踪推进。先登记一条课题，再关联到已立项的项目档案。"
              action={
                <Button type="button" size="sm" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  登记课题
                </Button>
              }
            />
          </div>
        ) : (
          <PlansTable
            rows={rows}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
            onEdit={openEdit}
            onLinkProject={setLinkTarget}
          />
        )}
      </SectionCard>

      <PlanFormDialog open={formOpen} onOpenChange={setFormOpen} plan={editing} />

      <LinkProjectDialog
        open={linkTarget !== null}
        onOpenChange={(open) => {
          if (!open) setLinkTarget(null);
        }}
        plan={linkTarget}
      />
    </div>
  );
};

export default PlansPage;
