import { Link } from 'react-router-dom';
import type { ExperimentRecord, InspectionRecord } from '@shared/api.interface';
import {
  EXPERIMENT_STATUS_LABELS,
  QUALIFIED_RESULT_LABELS,
} from '@shared/api.interface';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { StatusPill, qualifiedTone } from '@client/src/components/common/StatusPill';
import { formatDate } from './format';

interface RecentExperimentsPanelProps {
  items: ExperimentRecord[];
}

interface RecentInspectionsPanelProps {
  items: InspectionRecord[];
}

export const RecentExperimentsPanel = ({ items }: RecentExperimentsPanelProps) => {
  const rows: ExperimentRecord[] = items.slice(0, 8);

  return (
    <SectionCard
      title="近期实验"
      description="按实验日期倒序展示最多 8 条电子实验记录。"
      bodyClassName="p-0"
      actions={
        <Link to="/experiments" className="text-[12px] text-primary hover:underline">
          全部实验
        </Link>
      }
    >
      {rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            compact
            title="暂无实验记录"
            description="在实验记录中心新建实验后，最近记录会在此展示。"
          />
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((experiment: ExperimentRecord) => (
            <li key={experiment.id}>
              <Link
                to={`/experiments/${experiment.id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors hover:bg-accent/50"
              >
                <span className="doc-code">{experiment.code}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">
                  {experiment.title}
                </span>
                <span className="hidden max-w-[180px] truncate text-[12px] text-muted-foreground md:block">
                  {experiment.projectName ?? '—'}
                </span>
                <span className="hidden w-16 truncate text-[12px] text-muted-foreground lg:block">
                  {experiment.experimenterName ?? '—'}
                </span>
                <span className="tnum w-[76px] text-[11px] text-muted-foreground">
                  {formatDate(experiment.occurredAt)}
                </span>
                <StatusPill
                  tone={experiment.status === 'submitted' ? 'progress' : 'neutral'}
                  dot={false}
                >
                  {EXPERIMENT_STATUS_LABELS[experiment.status]}
                </StatusPill>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};

export const RecentInspectionsPanel = ({ items }: RecentInspectionsPanelProps) => {
  const rows: InspectionRecord[] = items.slice(0, 6);

  return (
    <SectionCard title="近期检测" description="第三方检测机构与结论。">
      {rows.length === 0 ? (
        <EmptyState
          compact
          title="暂无检测记录"
          description="登记第三方检测后，结论会在此汇总。"
        />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((inspection: InspectionRecord) => (
            <li key={inspection.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[12px] text-foreground">
                  {inspection.agency}
                </span>
                <StatusPill tone={qualifiedTone(inspection.conclusion)} dot={false}>
                  {QUALIFIED_RESULT_LABELS[inspection.conclusion]}
                </StatusPill>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="min-w-0 truncate">{inspection.projectName ?? '—'}</span>
                <span className="tnum shrink-0">
                  {formatDate(inspection.reportDate ?? inspection.sentAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};
