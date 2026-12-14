import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Pencil, RefreshCw } from 'lucide-react';
import {
  PROJECT_DOMAIN_LABELS,
  PROJECT_FLOW_TYPE_LABELS,
  PROJECT_STAGE_LABELS,
  PROJECT_STATUS_LABELS,
  type ProjectDetail,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import FieldList, { type FieldItem } from '@client/src/components/common/FieldList';
import UserRefText from '@client/src/components/common/UserRefText';
import {
  StatusPill,
  projectStatusTone,
  stageTone,
} from '@client/src/components/common/StatusPill';
import { formatDateTime, formatDay } from './utils';

interface ProjectHeaderProps {
  project: ProjectDetail;
  onEdit: () => void;
  onStage: () => void;
  onExport: () => void;
}

const ProjectHeader = ({ project, onEdit, onStage, onExport }: ProjectHeaderProps) => {
  const metaItems: FieldItem[] = [
    { label: '领域', value: PROJECT_DOMAIN_LABELS[project.domain] },
    { label: '部门', value: project.department },
    { label: '负责人', value: <UserRefText id={project.ownerId} name={project.ownerName} /> },
    {
      label: '实际开始',
      value: project.actualStart
        ? formatDay(project.actualStart)
        : project.actualStartUnknown
          ? '待确认'
          : null,
      mono: true,
    },
    { label: '导入日期', value: formatDay(project.importDate), mono: true },
    {
      label: '最近更新',
      value: formatDateTime(project.lastActivityAt ?? project.updatedAt),
      mono: true,
    },
  ];

  return (
    <div className="rise space-y-3">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回项目中心
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="doc-code">{project.code}</span>
            <span className="text-[11px] text-muted-foreground">
              {PROJECT_STAGE_LABELS[project.stage]} · 进度 {project.progress}%
            </span>
          </div>
          <h1 className="font-display break-words text-[22px] leading-tight text-foreground">
            {project.name}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusPill tone={project.flowType === 'ongoing' ? 'warning' : 'progress'}>
              {PROJECT_FLOW_TYPE_LABELS[project.flowType]}
            </StatusPill>
            <StatusPill tone={stageTone(project.stage)}>
              {PROJECT_STAGE_LABELS[project.stage]}
            </StatusPill>
            <StatusPill tone={projectStatusTone(project.status)}>
              {PROJECT_STATUS_LABELS[project.status]}
            </StatusPill>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="size-3.5" />
            编辑项目信息
          </Button>
          <Button size="sm" onClick={onStage}>
            <RefreshCw className="size-3.5" />
            更新阶段与进度
          </Button>
          <Button variant="outline" size="sm" onClick={onExport}>
            <Download className="size-3.5" />
            导出项目档案
          </Button>
        </div>
      </div>

      <div className="rounded-md border border-border bg-card px-4 py-3">
        <FieldList items={metaItems} columns={3} />
      </div>
    </div>
  );
};

export default ProjectHeader;
