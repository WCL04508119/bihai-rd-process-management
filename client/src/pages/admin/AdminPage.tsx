import PageHeader from '@client/src/components/common/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@client/src/components/ui/tabs';
import SettingsTab from './components/SettingsTab';
import TemplatesTab from './components/TemplatesTab';
import AccountsTab from './components/AccountsTab';
import AuditTab from './components/AuditTab';

const AdminPage = () => (
  <div className="space-y-5">
    <PageHeader
      title="系统管理"
      eyebrow="GOV-01 / GOV-03 / GOV-07 / GOV-08 / GOV-09"
      description="维护正式上线日期、组织与部门字典、编号与提醒规则、核心团队名单与备份策略；模板按版本管理，账号与数据变更全部留痕。"
    />

    <Tabs defaultValue="settings" className="gap-4">
      <TabsList className="h-9 w-full justify-start overflow-x-auto sm:w-fit">
        <TabsTrigger value="settings" className="flex-none px-3 text-[13px]">
          基础配置
        </TabsTrigger>
        <TabsTrigger value="templates" className="flex-none px-3 text-[13px]">
          专业与指标模板
        </TabsTrigger>
        <TabsTrigger value="accounts" className="flex-none px-3 text-[13px]">
          账号与权限
        </TabsTrigger>
        <TabsTrigger value="audit" className="flex-none px-3 text-[13px]">
          数据留痕
        </TabsTrigger>
      </TabsList>

      <TabsContent value="settings">
        <SettingsTab />
      </TabsContent>
      <TabsContent value="templates">
        <TemplatesTab />
      </TabsContent>
      <TabsContent value="accounts">
        <AccountsTab />
      </TabsContent>
      <TabsContent value="audit">
        <AuditTab />
      </TabsContent>
    </Tabs>
  </div>
);

export default AdminPage;
