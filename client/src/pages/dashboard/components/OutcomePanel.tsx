import { Link } from 'react-router-dom';
import { Archive, ClipboardCheck, FileText, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DashboardOverview } from '@shared/api.interface';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';

type PlanStat = DashboardOverview['plans'][number];
type ArchiveSummary = DashboardOverview['archiveSummary'];

interface OutcomePanelProps {
  plans: PlanStat[];
  archiveSummary: ArchiveSummary;
}

interface PlanMetric {
  key: string;
  label: string;
  value: number;
  barClass: string;
}

interface SummaryItem {
  key: string;
  label: string;
  value: number;
  to: string;
  icon: LucideIcon;
}

const OutcomePanel = ({ plans, archiveSummary }: OutcomePanelProps) => {
  const maxValue: number = plans.reduce(
    (acc: number, plan: PlanStat) => Math.max(acc, plan.planned, plan.linked, plan.done),
    0,
  );

  const summary: SummaryItem[] = [
    {
      key: 'archived',
      label: '已归档成果',
      value: archiveSummary.archived,
      to: '/archives',
      icon: Archive,
    },
    {
      key: 'transfers',
      label: '生产移交',
      value: archiveSummary.transfers,
      to: '/archives',
      icon: ClipboardCheck,
    },
    {
      key: 'cases',
      label: '应用案例',
      value: archiveSummary.cases,
      to: '/archives',
      icon: FileText,
    },
    {
      key: 'coreDocs',
      label: '核心资料',
      value: archiveSummary.coreDocs,
      to: '/core-docs',
      icon: ShieldCheck,
    },
  ];

  return (
    <SectionCard
      title="成果与计划"
      description="年度研发计划推进情况与归档成果总览。"
      actions={
        <Link to="/plans" className="text-[12px] text-primary hover:underline">
          查看年度计划
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <div className="text-[12px] font-medium text-foreground">年度计划统计</div>
          {plans.length === 0 ? (
            <EmptyState compact title="暂无年度计划" description="在年度研发计划中登记课题后汇总。" />
          ) : (
            <ul className="space-y-3">
              {plans.map((plan: PlanStat) => {
                const metrics: PlanMetric[] = [
                  { key: 'planned', label: '计划', value: plan.planned, barClass: 'bg-status-inprogress' },
                  { key: 'linked', label: '关联项目', value: plan.linked, barClass: 'bg-primary' },
                  { key: 'done', label: '已完成', value: plan.done, barClass: 'bg-status-done' },
                ];
                return (
                  <li key={plan.planYear} className="flex items-center gap-3">
                    <span className="tnum w-12 shrink-0 text-[12px] text-foreground">
                      {plan.planYear}
                    </span>
                    <div className="grid flex-1 grid-cols-3 gap-3">
                      {metrics.map((metric: PlanMetric) => (
                        <div key={metric.key} className="space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                            <span className="truncate">{metric.label}</span>
                            <span className="tnum text-foreground">{metric.value}</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-1.5 rounded-full ${metric.barClass}`}
                              style={{
                                width: `${
                                  maxValue > 0
                                    ? Math.max(
                                        metric.value > 0 ? 2 : 0,
                                        Math.round((metric.value / maxValue) * 100),
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <div className="text-[12px] font-medium text-foreground">成果与知识资产</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {summary.map((item: SummaryItem) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  className="rounded-md border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Icon className="size-3.5" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <div className="tnum mt-1.5 text-[18px] font-semibold leading-none text-foreground">
                    {item.value}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </SectionCard>
  );
};

export default OutcomePanel;
