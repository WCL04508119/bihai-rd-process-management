import { Link } from 'react-router-dom';
import type { DashboardOverview, ProjectRecord } from '@shared/api.interface';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { formatDate } from './format';

type StaleProject = DashboardOverview['staleProjects'][number];
type IncompleteProject = DashboardOverview['incompleteProjects'][number];

interface StaleProjectsPanelProps {
  items: StaleProject[];
}

interface IncompleteDocsPanelProps {
  items: IncompleteProject[];
}

interface LowestCompletenessPanelProps {
  projects: ProjectRecord[];
}

const STALE_OVERDUE_DAYS = 14;

const completenessBarClass = (value: number): string => {
  if (value >= 90) return 'bg-status-done';
  if (value >= 70) return 'bg-status-inprogress';
  if (value >= 50) return 'bg-status-warning';
  return 'bg-status-overdue';
};

export const LowestCompletenessPanel = ({ projects }: LowestCompletenessPanelProps) => {
  const rows: ProjectRecord[] = [...projects]
    .sort((a: ProjectRecord, b: ProjectRecord) => a.completeness - b.completeness)
    .slice(0, 5);

  return (
    <SectionCard
      title="资料完整度最低的项目"
      description="优先补齐缺少的档案资料。"
      actions={
        <Link to="/projects" className="text-[12px] text-primary hover:underline">
          全部项目
        </Link>
      }
    >
      {rows.length === 0 ? (
        <EmptyState compact title="暂无项目档案" description="新建或导入项目后显示完整度排名。" />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((project: ProjectRecord) => (
            <li key={project.id}>
              <Link
                to={`/projects/${project.id}`}
                className="block space-y-1.5 py-2.5 transition-colors hover:bg-accent/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[12px] text-foreground">
                    {project.name}
                  </span>
                  <span className="tnum shrink-0 text-[11px] text-foreground">
                    {project.completeness}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="doc-code">{project.code}</span>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className={`block h-1 rounded-full ${completenessBarClass(project.completeness)}`}
                      style={{ width: `${Math.min(100, Math.max(0, project.completeness))}%` }}
                    />
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {project.department}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};

export const IncompleteDocsPanel = ({ items }: IncompleteDocsPanelProps) => {
  const rows: IncompleteProject[] = items.slice(0, 6);

  return (
    <SectionCard title="待补充资料提醒" description="资料未齐套的项目与待补项数量。">
      {rows.length === 0 ? (
        <EmptyState compact title="资料已齐套" description="当前没有需要补充的资料项。" />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((project: IncompleteProject) => (
            <li key={project.id}>
              <Link
                to={`/projects/${project.id}`}
                className="flex items-center gap-3 py-2.5 transition-colors hover:bg-accent/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] text-foreground">{project.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="doc-code">{project.code}</span>
                    <span className="truncate">{project.department}</span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="tnum text-[12px] text-foreground">{project.completeness}%</div>
                  <div className="tnum text-[11px] text-status-warning">
                    待补 {project.pendingSlots} 项
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};

export const StaleProjectsPanel = ({ items }: StaleProjectsPanelProps) => {
  const rows: StaleProject[] = items.slice(0, 6);

  return (
    <SectionCard
      title="长期未更新项目"
      description={`超过 ${STALE_OVERDUE_DAYS} 天没有新增进度或实验记录的项目。`}
      actions={
        <Link to="/projects" className="text-[12px] text-primary hover:underline">
          去更新进度
        </Link>
      }
    >
      {rows.length === 0 ? (
        <EmptyState compact title="更新状态良好" description="近期所有在研项目都有新记录。" />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((project: StaleProject) => {
            const overdue: boolean = project.days >= STALE_OVERDUE_DAYS;
            return (
              <li key={project.id} className="py-1 first:pt-0 last:pb-0">
                <Link
                  to={`/projects/${project.id}`}
                  className={`block border-l-2 px-3 py-2 transition-colors hover:bg-accent/50 ${
                    overdue ? 'border-l-status-overdue' : 'border-l-border'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[12px] text-foreground">
                      {project.name}
                    </span>
                    <span
                      className={`tnum shrink-0 text-[11px] ${
                        overdue ? 'text-status-overdue' : 'text-muted-foreground'
                      }`}
                    >
                      {project.days} 天未更新
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="doc-code">{project.code}</span>
                    <span>最近活动 {formatDate(project.lastActivityAt)}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
};
