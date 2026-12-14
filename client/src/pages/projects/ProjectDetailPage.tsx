import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, FolderX } from 'lucide-react';
import { toast } from 'sonner';
import { fetchProjectDetail } from '@client/src/api/projects';
import { ApiError } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@client/src/components/ui/tabs';
import EmptyState from '@client/src/components/common/EmptyState';
import ProjectHeader from './detail/ProjectHeader';
import ProjectSidebar from './detail/ProjectSidebar';
import OverviewTab from './detail/OverviewTab';
import ProgressTab from './detail/ProgressTab';
import DocsTab from './detail/DocsTab';
import ExperimentsTab from './detail/ExperimentsTab';
import AssetsTab from './detail/AssetsTab';
import TestingTab from './detail/TestingTab';
import RevisionsTab from './detail/RevisionsTab';
import ArchiveTab from './detail/ArchiveTab';
import StageProgressDialog from './detail/StageProgressDialog';
import EditProjectDialog from './detail/EditProjectDialog';
import { downloadProjectArchive } from './detail/utils';

const TABS = [
  { value: 'overview', label: '概览' },
  { value: 'progress', label: '进度与问题' },
  { value: 'docs', label: '资料与附件' },
  { value: 'experiments', label: '实验记录' },
  { value: 'assets', label: '方案与材料' },
  { value: 'testing', label: '验证与检测' },
  { value: 'revisions', label: '修订历史' },
  { value: 'archive', label: '结题归档' },
] as const;

const DetailSkeleton = () => (
  <div className="space-y-5">
    <div className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-7 w-2/3" />
      <Skeleton className="h-5 w-48" />
    </div>
    <Skeleton className="h-24 w-full" />
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
      <div className="space-y-4 lg:col-span-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  </div>
);

const ProjectDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const projectId = id ?? '';
  const requestedTab = searchParams.get('tab');
  const initialTab = requestedTab === 'files' ? 'docs' : requestedTab;
  const [tab, setTab] = useState<string>(() =>
    TABS.some((item) => item.value === initialTab) ? (initialTab as string) : 'overview',
  );
  const [editOpen, setEditOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => fetchProjectDetail(projectId),
    enabled: Boolean(projectId),
    retry: false,
  });

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (isError || !data) {
    const notFound =
      (error instanceof ApiError && error.status === 404) || !projectId;

    return (
      <div className="space-y-5">
        {notFound ? (
          <EmptyState
            icon={FolderX}
            title="项目不存在"
            description="该项目可能已被删除，或链接中的项目编号有误。请返回项目中心重新选择。"
            action={
              <Button asChild>
                <Link to="/projects">返回项目中心</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={AlertCircle}
            title="项目档案加载失败"
            description="网络或服务异常，请重试；若持续失败请联系管理员。"
            action={
              <Button onClick={() => void refetch()}>重新加载</Button>
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ProjectHeader
        project={data}
        onEdit={() => setEditOpen(true)}
        onStage={() => setStageOpen(true)}
        onExport={() => {
          downloadProjectArchive(data);
          toast.success('项目档案已导出为 CSV');
        }}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <ProjectSidebar project={data} onSelectStage={() => setStageOpen(true)} />
        </aside>

        <div className="min-w-0 lg:col-span-2">
          <Tabs value={tab} onValueChange={setTab} className="min-w-0">
            <div className="-mx-1 overflow-x-auto px-1">
              <TabsList className="h-9 w-max min-w-full justify-start gap-0.5">
                {TABS.map((item) => (
                  <TabsTrigger
                    key={item.value}
                    value={item.value}
                    className="flex-none px-3 text-[12.5px]"
                  >
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <TabsContent value="overview" className="mt-4">
              <OverviewTab project={data} />
            </TabsContent>
            <TabsContent value="progress" className="mt-4">
              <ProgressTab
                project={data}
                onOpenStageDialog={() => setStageOpen(true)}
              />
            </TabsContent>
            <TabsContent value="docs" className="mt-4">
              <DocsTab project={data} />
            </TabsContent>
            <TabsContent value="experiments" className="mt-4">
              <ExperimentsTab project={data} />
            </TabsContent>
            <TabsContent value="assets" className="mt-4">
              <AssetsTab projectId={data.id} domain={data.domain} />
            </TabsContent>
            <TabsContent value="testing" className="mt-4">
              <TestingTab project={data} />
            </TabsContent>
            <TabsContent value="revisions" className="mt-4">
              <RevisionsTab project={data} />
            </TabsContent>
            <TabsContent value="archive" className="mt-4">
              <ArchiveTab project={data} />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <EditProjectDialog project={data} open={editOpen} onOpenChange={setEditOpen} />
      <StageProgressDialog
        projectId={data.id}
        open={stageOpen}
        onOpenChange={setStageOpen}
        initialStage={data.stage}
        initialProgress={data.progress}
      />
    </div>
  );
};

export default ProjectDetailPage;
