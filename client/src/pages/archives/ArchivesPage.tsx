import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '@client/src/components/common/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@client/src/components/ui/tabs';
import ClosureTab from './components/ClosureTab';
import ResultTab from './components/ResultTab';
import TransferTab from './components/TransferTab';

const ArchivesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  const [tab, setTab] = useState('closure');

  const handleProjectChange = (value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('projectId', value);
    else next.delete('projectId');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="成果档案"
        description="结题归档前核对项目资料构成，提交结题结论后形成成果档案，并记录成果向生产移交的方案与文件。"
      />

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList className="h-9 w-fit">
          <TabsTrigger value="closure" className="px-4 text-[13px]">
            结题归档
          </TabsTrigger>
          <TabsTrigger value="results" className="px-4 text-[13px]">
            成果档案
          </TabsTrigger>
          <TabsTrigger value="transfer" className="px-4 text-[13px]">
            生产移交
          </TabsTrigger>
        </TabsList>

        <TabsContent value="closure">
          <ClosureTab projectId={projectId} onProjectChange={handleProjectChange} />
        </TabsContent>
        <TabsContent value="results">
          <ResultTab projectId={projectId} onProjectChange={handleProjectChange} />
        </TabsContent>
        <TabsContent value="transfer">
          <TransferTab projectId={projectId} onProjectChange={handleProjectChange} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ArchivesPage;
