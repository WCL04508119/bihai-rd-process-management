import type { DashboardStats } from '@shared/api.interface';

interface MetricCardsProps {
  stats: DashboardStats;
}

interface MetricItem {
  label: string;
  value: number;
  hint: string;
}

const MetricCards = ({ stats }: MetricCardsProps) => {
  const metrics: MetricItem[] = [
    {
      label: '在研项目',
      value: stats.activeProjects,
      hint: `平均完整度 ${stats.avgCompleteness}%`,
    },
    { label: '上线时在研', value: stats.ongoingProjects, hint: '接续导入的在研项目' },
    { label: '上线后新立项', value: stats.newProjects, hint: '系统上线后登记' },
    { label: '已结题归档', value: stats.closedProjects, hint: `归档成果 ${stats.archived} 份` },
    { label: '实验记录数', value: stats.experiments, hint: '累计电子实验记录' },
    { label: '待补资料项', value: stats.pendingDocs, hint: '资料清单待补充项' },
  ];

  return (
    <section data-ai-section-type="card-stat" className="space-y-3">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map((metric: MetricItem) => (
          <div
            key={metric.label}
            className="rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/40"
          >
            <div className="text-[11px] leading-4 text-muted-foreground">{metric.label}</div>
            <div className="tnum mt-1.5 text-[24px] font-semibold leading-none text-foreground">
              {metric.value}
            </div>
            <div className="mt-1.5 truncate text-[11px] leading-4 text-muted-foreground">
              {metric.hint}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border border-border bg-card px-4 py-2.5 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-status-warning" />
          长期未更新
          <span className="tnum font-medium text-foreground">{stats.staleProjects}</span> 项
        </span>
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-status-overdue" />
          未解决问题
          <span className="tnum font-medium text-foreground">{stats.openIssues}</span> 项
        </span>
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-status-done" />
          已归档成果
          <span className="tnum font-medium text-foreground">{stats.archived}</span> 份
        </span>
      </div>
    </section>
  );
};

export default MetricCards;
