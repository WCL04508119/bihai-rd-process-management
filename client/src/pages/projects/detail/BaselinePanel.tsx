import type { ProjectDetail } from '@shared/api.interface';
import SectionCard from '@client/src/components/common/SectionCard';
import FieldList, { type FieldItem } from '@client/src/components/common/FieldList';
import { StatusPill } from '@client/src/components/common/StatusPill';
import { formatDateTime } from './utils';

const BaselinePanel = ({ project }: { project: ProjectDetail }) => {
  const items: FieldItem[] = [
    { label: '已完成工作', value: project.baselineCompleted, span: 3 },
    { label: '最新技术方案 / 配方工艺', value: project.baselineSolution, span: 3 },
    { label: '代表性结论与性能数据', value: project.baselineResults, span: 3 },
    { label: '已有报告', value: project.baselineReports, span: 3 },
    { label: '未解决问题', value: project.baselineIssues, span: 3 },
    { label: '后续计划', value: project.baselineNextPlan, span: 3 },
    { label: '基线说明', value: project.baselineNote, span: 3 },
  ];

  return (
    <SectionCard
      eyebrow="HIS-03 / HIS-08"
      title="历史在研基线"
      description="上线时补录的既有资料，用于接续在研项目，与上线后的记录分开保存。"
      actions={
        <StatusPill tone="highlight" dot={false}>
          历史基线资料
        </StatusPill>
      }
      bodyClassName="space-y-3"
    >
      <FieldList items={items} columns={3} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-sm border border-highlight/30 bg-highlight/5 px-3 py-2 text-[11px] text-muted-foreground">
        <span>补录人 {project.baselineEnteredBy ?? '—'}</span>
        <span className="tnum">
          系统补录时间 {formatDateTime(project.baselineEnteredAt)}
        </span>
        <span>本区块不计入上线后进度与时间线统计</span>
      </div>
    </SectionCard>
  );
};

export default BaselinePanel;
