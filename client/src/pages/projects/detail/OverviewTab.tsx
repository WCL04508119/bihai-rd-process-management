import type { ProjectDetail } from '@shared/api.interface';
import SectionCard from '@client/src/components/common/SectionCard';
import FieldList, { type FieldItem } from '@client/src/components/common/FieldList';
import BaselinePanel from './BaselinePanel';
import TimelineList from './TimelineList';
import { formatDay } from './utils';

const TagList = ({ tags }: { tags: string[] }) => {
  if (tags.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] leading-5 text-muted-foreground"
        >
          {tag}
        </span>
      ))}
    </div>
  );
};

const OverviewTab = ({ project }: { project: ProjectDetail }) => {
  const items: FieldItem[] = [
    { label: '研发背景', value: project.background, span: 3 },
    { label: '研发目标', value: project.objective, span: 3 },
    { label: '目标及指标', value: project.targetMetrics, span: 3 },
    { label: '预期成果', value: project.expectedOutput, span: 3 },
    { label: '技术路线', value: project.technicalRoute, span: 3 },
    {
      label: '计划起止',
      value: `${formatDay(project.planStart)} ~ ${formatDay(project.planEnd)}`,
      mono: true,
    },
    { label: '标签', value: <TagList tags={project.tags} /> },
    {
      label: '成员',
      value:
        project.memberNames.length > 0 ? project.memberNames.join('、') : null,
    },
  ];

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="PRJ-03"
        title="基本信息"
        actions={
          project.product ? (
            <span className="text-[11px] text-muted-foreground">产品 {project.product}</span>
          ) : null
        }
      >
        <FieldList items={items} columns={3} />
      </SectionCard>

      {project.flowType === 'ongoing' ? <BaselinePanel project={project} /> : null}

      <SectionCard
        eyebrow="HIS-10"
        title="研发时间线"
        description="按发生时间串联基线补录、进展、实验、检测与修订记录。"
        bodyClassName="p-0"
      >
        <TimelineList
          items={project.timeline}
          projectId={project.id}
          emptyTitle="暂无时间线记录"
          emptyDescription="登记阶段进展、实验或资料后，时间线会自动汇总。"
        />
      </SectionCard>
    </div>
  );
};

export default OverviewTab;
