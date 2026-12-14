import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import type { DashboardQuery } from '@shared/api.interface';
import { PROJECT_STAGE_LABELS } from '@shared/api.interface';
import { fetchDashboard } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import PageHeader from '@client/src/components/common/PageHeader';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import BarList from './components/BarList';
import DashboardFilters from './components/DashboardFilters';
import DashboardSkeleton from './components/DashboardSkeleton';
import MetricCards from './components/MetricCards';
import OutcomePanel from './components/OutcomePanel';
import { RecentExperimentsPanel, RecentInspectionsPanel } from './components/RecentPanels';
import {
  IncompleteDocsPanel,
  LowestCompletenessPanel,
  StaleProjectsPanel,
} from './components/RiskPanels';
import TimelinePanel from './components/DashboardTimeline';

const DashboardPage = () => {
  const [query, setQuery] = useState<DashboardQuery>({});

  const patchQuery = useCallback((patch: Partial<DashboardQuery>) => {
    setQuery((prev: DashboardQuery) => ({ ...prev, ...patch }));
  }, []);

  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['dashboard', 'overview', query],
    queryFn: () => fetchDashboard(query),
    staleTime: 30_000,
  });

  const handleRefresh = () => {
    void refetch();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="DASH-01 · 只读总览"
        title="研发驾驶舱"
        description="在研项目、阶段分布、资料完整度、研发动态与年度成果的只读总览，数据来自项目档案的实时聚合。"
        actions={
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isFetching}>
            <RefreshCw className={isFetching ? 'animate-spin' : ''} />
            {isFetching ? '刷新中' : '刷新数据'}
          </Button>
        }
      />

      <DashboardFilters value={query} onChange={patchQuery} />

      {isLoading ? <DashboardSkeleton /> : null}

      {isError ? (
        <SectionCard title="数据载入失败" description="驾驶舱聚合接口未返回数据，可以重试。">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[13px] text-muted-foreground">
              {getApiErrorMessage(error, '无法获取驾驶舱数据')}
            </p>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw />
              重试
            </Button>
          </div>
        </SectionCard>
      ) : null}

      {data ? (
        <>
          <MetricCards stats={data.stats} />

          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="阶段分布" description="按当前所处阶段统计项目数量。">
              <BarList
                highlightMax
                emptyText="暂无阶段数据"
                items={data.stageDistribution.map((item) => ({
                  key: item.stage,
                  label: PROJECT_STAGE_LABELS[item.stage],
                  value: item.count,
                }))}
              />
            </SectionCard>
            <SectionCard title="部门分布" description="按承担部门统计项目数量。">
              <BarList
                highlightMax
                emptyText="暂无部门数据"
                items={data.departmentDistribution.map((item) => ({
                  key: item.department,
                  label: item.department,
                  value: item.count,
                }))}
              />
            </SectionCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <LowestCompletenessPanel projects={data.recentProjects} />
            <IncompleteDocsPanel items={data.incompleteProjects} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TimelinePanel items={data.timeline} />
            </div>
            <RecentInspectionsPanel items={data.recentInspections} />
          </div>

          <RecentExperimentsPanel items={data.recentExperiments} />

          <div className="grid gap-4 lg:grid-cols-3">
            <SectionCard
              title="未解决问题"
              description="项目档案中状态为未解决的问题项。"
              actions={
                <Button asChild variant="outline" size="sm">
                  <Link to="/projects">查看项目中心</Link>
                </Button>
              }
            >
              <div className="flex items-end gap-2">
                <span className="tnum text-[24px] font-semibold leading-none text-status-warning">
                  {data.stats.openIssues}
                </span>
                <span className="text-[12px] text-muted-foreground">项待闭环</span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                {data.stats.openIssues > 0
                  ? '在项目中心按项目逐条跟进，处理完成后到项目详情更新问题状态。'
                  : '当前没有未解决问题，继续保持记录闭环。'}
              </p>
            </SectionCard>
            <div className="lg:col-span-2">
              <StaleProjectsPanel items={data.staleProjects} />
            </div>
          </div>

          <OutcomePanel plans={data.plans} archiveSummary={data.archiveSummary} />
        </>
      ) : null}
    </div>
  );
};

export default DashboardPage;
