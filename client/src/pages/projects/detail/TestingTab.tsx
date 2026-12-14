import { Link } from 'react-router-dom';
import { ArrowUpRight, FlaskConical } from 'lucide-react';
import type { ProjectDetail } from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import SectionCard from '@client/src/components/common/SectionCard';
import TimelineList from './TimelineList';

const LINK_TYPES = ['validation', 'pilot', 'inspection', 'application'];

const TestingTab = ({ project }: { project: ProjectDetail }) => {
  const entries = project.timeline.filter((item) =>
    LINK_TYPES.includes(item.linkType ?? ''),
  );

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="VAL-01 / PIL-01 / TEST-01 / APP-01"
        title="验证与检测"
        description="性能验证、标准资料、中试、第三方检测与客户试用在「检测与应用」模块统一维护，本页只读展示关联到该项目的过程记录。"
        actions={
          <Button size="sm" asChild>
            <Link to={`/testing?projectId=${project.id}`}>
              <FlaskConical className="size-3.5" />
              进入检测与应用
            </Link>
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
          <span>
            已关联记录
            <span className="tnum ml-1 text-foreground">{entries.length}</span> 条
          </span>
          <Link
            to={`/testing?projectId=${project.id}`}
            className="inline-flex items-center gap-0.5 text-primary transition-colors hover:underline"
          >
            按项目筛选全部验证与检测记录
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </SectionCard>

      <SectionCard
        eyebrow="VAL-02 / TEST-02 / APP-02"
        title="项目过程记录"
        description="时间线中验证、中试、检测与试用类型的条目。"
        bodyClassName="p-0"
      >
        <TimelineList
          items={entries}
          projectId={project.id}
          emptyTitle="暂无验证与检测记录"
          emptyDescription="在「检测与应用」中登记内部验证、中试、第三方检测或客户试用后，会在此汇总。"
        />
      </SectionCard>
    </div>
  );
};

export default TestingTab;
