import { useMemo } from 'react';
import { CircleAlert, Clock3 } from 'lucide-react';
import type { ProjectDetail, ProjectStage } from '@shared/api.interface';
import SectionCard from '@client/src/components/common/SectionCard';
import StageRail from '@client/src/components/common/StageRail';
import { daysSince, formatDateTime } from './utils';

interface ProjectSidebarProps {
  project: ProjectDetail;
  onSelectStage: (stage: ProjectStage) => void;
}

const ProjectSidebar = ({ project, onSelectStage }: ProjectSidebarProps) => {
  const counts = useMemo(() => {
    const uploaded = project.docSlots.filter((slot) => slot.status === 'uploaded').length;
    const pending = project.docSlots.filter((slot) => slot.status === 'pending').length;
    const na = project.docSlots.filter((slot) => slot.status === 'na').length;
    return { uploaded, pending, na, total: project.docSlots.length };
  }, [project.docSlots]);

  const idleDays = daysSince(project.lastActivityAt ?? project.updatedAt);
  const overdue = idleDays !== null && idleDays > 30;
  const completeness = Math.max(0, Math.min(100, project.completeness));

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="PRJ-03"
        title="研发阶段"
        description="点击阶段节点可登记阶段进展"
      >
        <StageRail current={project.stage} onSelect={onSelectStage} />
      </SectionCard>

      <SectionCard eyebrow="PRJ-04" title="资料完整度">
        <div className="flex items-end justify-between gap-3">
          <span className="tnum font-display text-[24px] leading-none text-foreground">
            {completeness}%
          </span>
          <span className="tnum text-[11px] text-muted-foreground">
            {counts.total} 个槽位
          </span>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${completeness}%` }}
          />
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-sm bg-muted/60 px-1 py-1.5">
            <dt className="text-[10px] text-muted-foreground">已上传</dt>
            <dd className="tnum mt-0.5 text-[13px] text-foreground">{counts.uploaded}</dd>
          </div>
          <div className="rounded-sm bg-muted/60 px-1 py-1.5">
            <dt className="text-[10px] text-muted-foreground">待补充</dt>
            <dd className="tnum mt-0.5 text-[13px] text-status-warning">{counts.pending}</dd>
          </div>
          <div className="rounded-sm bg-muted/60 px-1 py-1.5">
            <dt className="text-[10px] text-muted-foreground">不适用</dt>
            <dd className="tnum mt-0.5 text-[13px] text-muted-foreground">{counts.na}</dd>
          </div>
        </dl>
      </SectionCard>

      <SectionCard title="最近更新">
        <div className="flex items-start gap-2">
          <Clock3 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 space-y-0.5">
            <div className="tnum text-[13px] text-foreground">
              {formatDateTime(project.lastActivityAt ?? project.updatedAt)}
            </div>
            <div
              className={`text-[11px] ${overdue ? 'text-status-overdue' : 'text-muted-foreground'}`}
            >
              {idleDays === null
                ? '暂无更新记录'
                : overdue
                  ? `距今天 ${idleDays} 天，超过 30 天未更新，建议补充进展`
                  : `距今天 ${idleDays} 天`}
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard eyebrow="PRJ-06" title="未解决问题">
        <div className="flex items-start gap-2">
          <CircleAlert
            className={`mt-0.5 size-3.5 shrink-0 ${
              project.openIssues > 0 ? 'text-status-warning' : 'text-muted-foreground'
            }`}
          />
          <div className="min-w-0 space-y-0.5">
            <div className="tnum text-[13px] text-foreground">
              {project.openIssues} 项待解决
            </div>
            <div className="text-[11px] text-muted-foreground">
              在「进度与问题」页签登记与关闭
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
};

export default ProjectSidebar;
