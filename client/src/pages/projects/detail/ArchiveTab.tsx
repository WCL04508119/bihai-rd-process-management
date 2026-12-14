import { Link } from 'react-router-dom';
import { Archive, ArrowUpRight } from 'lucide-react';
import {
  ARCHIVE_STATUS_LABELS,
  type ProjectDetail,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
import FieldList, { type FieldItem } from '@client/src/components/common/FieldList';
import { StatusPill } from '@client/src/components/common/StatusPill';
import { formatDay, formatDateTime } from './utils';

const ArchiveTab = ({ project }: { project: ProjectDetail }) => {
  const archive = project.archive;

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="RES-01 / RES-02"
        title="结题归档"
        description="结题时汇总目标达成情况、成熟度与未解决问题，形成可检索的成果档案。"
        actions={
          <Button size="sm" variant="outline" asChild>
            <Link to={`/archives?projectId=${project.id}`}>
              <Archive className="size-3.5" />
              {archive ? '查看成果档案' : '发起结题'}
            </Link>
          </Button>
        }
        bodyClassName="p-0"
      >
        {archive ? (
          <div className="px-4 py-3.5">
            <FieldList
              columns={3}
              items={
                [
                  { label: '归档编号', value: archive.archiveNo, mono: true },
                  { label: '档案标题', value: archive.title, span: 2 },
                  { label: '结题结论', value: archive.conclusion, span: 3 },
                  { label: '成熟度', value: archive.maturity },
                  { label: '结果版本', value: archive.resultVersion, mono: true },
                  {
                    label: '归档状态',
                    value: (
                      <StatusPill
                        tone={archive.status === 'archived' ? 'success' : 'warning'}
                      >
                        {ARCHIVE_STATUS_LABELS[archive.status]}
                      </StatusPill>
                    ),
                  },
                  { label: '未解决问题', value: archive.unresolved, span: 3 },
                  { label: '报告说明', value: archive.reportNote, span: 3 },
                  { label: '归档时间', value: formatDay(archive.closedAt), mono: true },
                  {
                    label: '经办人',
                    value: archive.operatorName,
                  },
                  {
                    label: '创建时间',
                    value: formatDateTime(archive.createdAt),
                    mono: true,
                  },
                ] satisfies FieldItem[]
              }
            />
          </div>
        ) : (
          <div className="px-4 py-3.5">
            <EmptyState
              compact
              icon={Archive}
              title="尚未结题归档"
              description="项目完成客户试用与结论确认后，在「成果档案与结题」中汇总资料并发起结题。"
              action={
                <Button size="sm" asChild>
                  <Link to={`/archives?projectId=${project.id}`}>
                    发起结题
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </Button>
              }
            />
          </div>
        )}
      </SectionCard>

      <SectionCard
        eyebrow="PRJ-03"
        title="结题准备情况"
        description="资料完整度与未解决问题会直接影响结题材料齐套。"
      >
        <FieldList
          columns={3}
          items={[
            {
              label: '资料完整度',
              value: `${project.completeness}%`,
              mono: true,
            },
            {
              label: '未解决问题',
              value: `${project.openIssues} 项`,
              mono: true,
            },
            {
              label: '实验记录',
              value: `${project.experimentCount} 条`,
              mono: true,
            },
            {
              label: '资料附件',
              value: `${project.fileCount} 份`,
              mono: true,
            },
            {
              label: '当前阶段',
              value: project.stage === 'closed' ? '已结题' : '进行中',
            },
            {
              label: '计划结束',
              value: formatDay(project.planEnd),
              mono: true,
            },
          ]}
        />
      </SectionCard>
    </div>
  );
};

export default ArchiveTab;
