import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X, Download } from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { QUALIFIED_RESULT_LABELS } from '@shared/api.interface';
import { fetchInspections } from '@client/src/api/quality';
import { getApiErrorMessage } from '@client/src/api/client';
import { downloadCsv } from '@client/src/utils/csv';
import PageHeader from '@client/src/components/common/PageHeader';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import { Button } from '@client/src/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@client/src/components/ui/tabs';
import ValidationTab from './components/ValidationTab';
import StandardTab from './components/StandardTab';
import PilotTab from './components/PilotTab';
import InspectionTab from './components/InspectionTab';
import ApplicationTab from './components/ApplicationTab';

const TAB_KEYS = ['validation', 'standard', 'pilot', 'inspection', 'application'] as const;
type TabKey = (typeof TAB_KEYS)[number];

const isTabKey = (value: string | null): value is TabKey =>
  value !== null && (TAB_KEYS as readonly string[]).includes(value);

const TestingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab: string | null = searchParams.get('tab');
  const activeTab: TabKey = isTabKey(rawTab) ? rawTab : 'validation';
  const projectId: string | null = searchParams.get('projectId');

  const handleTabChange = useCallback(
    (value: string) => {
      const next = new URLSearchParams(searchParams);
      if (isTabKey(value)) {
        next.set('tab', value);
      } else {
        next.delete('tab');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleProjectChange = useCallback(
    (value: string) => {
      const next = new URLSearchParams(searchParams);
      next.set('projectId', value);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const clearProject = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete('projectId');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="检测与应用 · VAL / PIL / TEST / APP"
        title="检测与应用"
        description="把内部验证、标准资料、中试放大、第三方检测与客户试用按项目串在一起：验证结论、标准有效期、中试偏差与送检报告都能回溯到同一样品编号。"
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              try {
                const result = await fetchInspections({
                  projectId: projectId ?? undefined,
                  pageSize: 100,
                });
                downloadCsv(
                  `检测汇总-${dayjs().format('YYYYMMDD')}.csv`,
                  ['编号', '项目', '送检机构', '样品批次', '送检日期', '报告编号', '出具单位', '结论', '费用'],
                  result.items.map((item) => [
                    item.code,
                    item.projectName ?? '',
                    item.agency,
                    item.sampleCode ?? '',
                    item.sentAt ?? '',
                    item.reportNo ?? '',
                    item.issuer ?? '',
                    QUALIFIED_RESULT_LABELS[item.conclusion],
                    item.fee ?? '',
                  ]),
                );
                toast.success('检测汇总已导出');
              } catch (error) {
                toast.error(getApiErrorMessage(error, '导出失败'));
              }
            }}
          >
            <Download className="size-3.5" />
            导出检测汇总
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-4 py-3">
        <span className="text-[12px] text-muted-foreground">项目筛选</span>
        <ProjectSelect
          value={projectId}
          onChange={handleProjectChange}
          placeholder="全部项目"
          className="h-9 w-[260px]"
        />
        {projectId ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="清除项目筛选"
            className="h-8 px-2 text-[12px] text-muted-foreground"
            onClick={clearProject}
          >
            <X className="size-3.5" />
            清除
          </Button>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            未选择项目时展示全部记录，从项目详情跳转会自动带入项目。
          </span>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="gap-0">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1 sm:w-fit">
          <TabsTrigger value="validation" className="px-3 py-1.5 text-[13px]">
            内部验证
          </TabsTrigger>
          <TabsTrigger value="standard" className="px-3 py-1.5 text-[13px]">
            标准资料库
          </TabsTrigger>
          <TabsTrigger value="pilot" className="px-3 py-1.5 text-[13px]">
            中试记录
          </TabsTrigger>
          <TabsTrigger value="inspection" className="px-3 py-1.5 text-[13px]">
            第三方检测
          </TabsTrigger>
          <TabsTrigger value="application" className="px-3 py-1.5 text-[13px]">
            客户试用
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="validation"
          className="mt-3 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 duration-200"
        >
          <ValidationTab projectId={projectId} />
        </TabsContent>
        <TabsContent
          value="standard"
          className="mt-3 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 duration-200"
        >
          <StandardTab projectId={projectId} />
        </TabsContent>
        <TabsContent
          value="pilot"
          className="mt-3 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 duration-200"
        >
          <PilotTab projectId={projectId} />
        </TabsContent>
        <TabsContent
          value="inspection"
          className="mt-3 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 duration-200"
        >
          <InspectionTab projectId={projectId} />
        </TabsContent>
        <TabsContent
          value="application"
          className="mt-3 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 duration-200"
        >
          <ApplicationTab projectId={projectId} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TestingPage;
