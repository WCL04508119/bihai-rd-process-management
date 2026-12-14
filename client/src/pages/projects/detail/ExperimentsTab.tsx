import { Link } from 'react-router-dom';
import { FlaskConical, Plus } from 'lucide-react';
import {
  EXPERIMENT_STATUS_LABELS,
  PROJECT_STAGE_LABELS,
  TARGET_RESULT_LABELS,
  type ProjectDetail,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
import { StatusPill, stageTone, targetTone } from '@client/src/components/common/StatusPill';
import { formatDay } from './utils';

const ExperimentsTab = ({ project }: { project: ProjectDetail }) => {
  const experiments = project.experiments;

  return (
    <SectionCard
      eyebrow="ELN-01 / ELN-05"
      title="实验记录"
      description="该项目下已提交与草稿的实验记录，点击查看指标、结论与修订。"
      actions={
        <Button size="sm" asChild>
          <Link to={`/experiments/new?projectId=${project.id}`}>
            <Plus className="size-3.5" />
            新建实验
          </Link>
        </Button>
      }
      bodyClassName="p-0"
    >
      {experiments.length === 0 ? (
        <div className="px-4 py-3.5">
          <EmptyState
            compact
            icon={FlaskConical}
            title="暂无实验记录"
            description="在本项目下新建实验，实验编号与指标会自动关联到项目时间线。"
            action={
              <Button size="sm" variant="outline" asChild>
                <Link to={`/experiments/new?projectId=${project.id}`}>新建实验</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="hidden items-center gap-2 border-b border-border bg-muted/60 px-4 py-1.5 text-[11px] text-muted-foreground sm:flex">
            <span className="w-[128px] shrink-0">编号</span>
            <span className="min-w-0 flex-1">标题</span>
            <span className="w-[72px] shrink-0">阶段</span>
            <span className="w-[80px] shrink-0">实验人</span>
            <span className="w-[88px] shrink-0">发生日期</span>
            <span className="w-[76px] shrink-0">状态</span>
          </div>
          <ul className="divide-y divide-border">
            {experiments.map((experiment) => (
              <li key={experiment.id}>
                <Link
                  to={`/experiments/${experiment.id}`}
                  className="block px-4 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <span className="doc-code w-[128px] shrink-0">
                      {experiment.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">
                      {experiment.title}
                    </span>
                    <span className="w-[72px] shrink-0">
                      <StatusPill tone={stageTone(experiment.stage)} dot={false}>
                        {PROJECT_STAGE_LABELS[experiment.stage]}
                      </StatusPill>
                    </span>
                    <span className="w-[80px] shrink-0 truncate text-[12px] text-muted-foreground">
                      {experiment.experimenterName ?? '—'}
                    </span>
                    <span className="tnum w-[88px] shrink-0 text-[11px] text-muted-foreground">
                      {formatDay(experiment.occurredAt)}
                    </span>
                    <span className="flex w-[76px] shrink-0 items-center gap-1">
                      <StatusPill
                        tone={
                          experiment.status === 'submitted' ? 'success' : 'neutral'
                        }
                        dot={false}
                      >
                        {EXPERIMENT_STATUS_LABELS[experiment.status]}
                      </StatusPill>
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <StatusPill tone={targetTone(experiment.reachedTarget)} dot={false}>
                      {TARGET_RESULT_LABELS[experiment.reachedTarget]}
                    </StatusPill>
                    <span className="min-w-0 break-words">
                      结论：{experiment.conclusion ?? '—'}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </SectionCard>
  );
};

export default ExperimentsTab;
