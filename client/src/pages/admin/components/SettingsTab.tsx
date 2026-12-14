import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DatabaseBackup, Plus, Save, X } from 'lucide-react';
import type { AppSettings, UpdateSettingsRequest } from '@shared/api.interface';
import { fetchSettings, updateSettings } from '@client/src/api/assets';
import { getApiErrorMessage } from '@client/src/api/client';
import DateField from '@client/src/components/common/DateField';
import FieldList from '@client/src/components/common/FieldList';
import SectionCard from '@client/src/components/common/SectionCard';
import { AppUserMultiSelect } from '@client/src/components/common/AppUserSelect';
import { AppUserText } from '@client/src/components/common/AppUserText';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Textarea } from '@client/src/components/ui/textarea';

interface SettingsFormState {
  launchDate: string | null;
  organizationName: string;
  departments: string[];
  coreTeamUserIds: string[];
  numberingRule: string;
  reminderStaleDays: string;
  reminderPendingDays: string;
  backupPolicy: string;
  backupRpo: string;
  backupRto: string;
  retentionPolicy: string;
}

const toFormState = (settings: AppSettings): SettingsFormState => ({
  launchDate: settings.launchDate,
  organizationName: settings.organizationName,
  departments: settings.departments,
  coreTeamUserIds: settings.coreTeamUserIds,
  numberingRule: settings.numberingRule,
  reminderStaleDays: String(settings.reminderStaleDays),
  reminderPendingDays: String(settings.reminderPendingDays),
  backupPolicy: settings.backupPolicy,
  backupRpo: settings.backupRpo,
  backupRto: settings.backupRto,
  retentionPolicy: settings.retentionPolicy,
});

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

const SettingsTab = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SettingsFormState | null>(null);
  const [departmentInput, setDepartmentInput] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['settings'],
    queryFn: fetchSettings,
  });

  useEffect(() => {
    if (data) setForm(toFormState(data));
  }, [data]);

  const patch = (next: Partial<SettingsFormState>) =>
    setForm((prev) => (prev ? { ...prev, ...next } : prev));

  const mutation = useMutation({
    mutationFn: (payload: UpdateSettingsRequest) => updateSettings(payload),
    retry: false,
    onSuccess: async (saved: AppSettings) => {
      toast.success('基础配置已保存');
      setForm(toFormState(saved));
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '保存失败')),
  });

  const backupItems = useMemo(() => {
    if (!form) return [];
    return [
      { label: '备份策略', value: form.backupPolicy || '—', span: 3 as const },
      { label: 'RPO（恢复点目标）', value: form.backupRpo || '—', mono: true },
      { label: 'RTO（恢复时间目标）', value: form.backupRto || '—', mono: true },
      { label: '保留策略', value: form.retentionPolicy || '—' },
    ];
  }, [form]);

  if (isLoading || (!form && !isError)) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 rounded-md border border-border bg-card p-4 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
        <div className="space-y-3 rounded-md border border-border bg-card p-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !form) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-6 py-10 text-center">
        <p className="text-[12px] text-muted-foreground">系统配置加载失败，请稍后重试。</p>
        <Button size="sm" variant="outline" onClick={() => void refetch()}>
          重试
        </Button>
      </div>
    );
  }

  const addDepartment = () => {
    const name = departmentInput.trim();
    if (!name) return;
    if (form.departments.includes(name)) {
      toast.error('该部门已在字典中');
      return;
    }
    patch({ departments: [...form.departments, name] });
    setDepartmentInput('');
  };

  const removeDepartment = (name: string) => {
    patch({ departments: form.departments.filter((item) => item !== name) });
  };

  const submit = () => {
    if (!form.organizationName.trim()) {
      toast.error('请填写组织名称');
      return;
    }
    const staleDays = Number(form.reminderStaleDays);
    const pendingDays = Number(form.reminderPendingDays);
    if (!Number.isFinite(staleDays) || staleDays < 0) {
      toast.error('长期未更新提醒天数需为非负整数');
      return;
    }
    if (!Number.isFinite(pendingDays) || pendingDays < 0) {
      toast.error('待补资料提醒天数需为非负整数');
      return;
    }
    mutation.mutate({
      launchDate: form.launchDate,
      organizationName: form.organizationName.trim(),
      departments: form.departments,
      coreTeamUserIds: form.coreTeamUserIds,
      numberingRule: form.numberingRule.trim(),
      reminderStaleDays: Math.round(staleDays),
      reminderPendingDays: Math.round(pendingDays),
      backupPolicy: form.backupPolicy.trim(),
      backupRpo: form.backupRpo.trim(),
      backupRto: form.backupRto.trim(),
      retentionPolicy: form.retentionPolicy.trim(),
    });
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="基础配置"
        description="正式上线日期用于识别「上线时在研 / 上线后新立项」，编号规则与提醒规则对全站生效。"
        actions={
          <div className="flex items-center gap-3">
            <span className="tnum text-[11px] text-muted-foreground">
              最近保存：{formatDateTime(data?.updatedAt ?? null)}
            </span>
            <Button className="gap-1.5" onClick={submit} disabled={mutation.isPending}>
              <Save className="size-3.5" />
              {mutation.isPending ? '保存中…' : '保存配置'}
            </Button>
          </div>
        }
        bodyClassName="space-y-4"
      >
        {data?.updatedBy ? (
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            最近保存人：
            <AppUserText id={data.updatedBy} />
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>正式上线日期</Label>
            <DateField
              value={form.launchDate}
              onChange={(value: string | null) => patch({ launchDate: value })}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              以该日期为界识别在研项目：之前已存在的项目按「上线时在研」接续，之后按新立项流程。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-org">组织名称</Label>
            <Input
              id="settings-org"
              value={form.organizationName}
              placeholder="如：北京碧海能源装备有限公司"
              onChange={(event) => patch({ organizationName: event.target.value })}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="settings-dept">部门字典</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="settings-dept"
                value={departmentInput}
                className="h-9 w-56"
                placeholder="输入部门名称后添加"
                onChange={(event) => setDepartmentInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addDepartment();
                  }
                }}
              />
              <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={addDepartment}>
                <Plus className="size-3.5" />
                添加
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {form.departments.length === 0 ? (
                <span className="text-[11px] text-muted-foreground">
                  暂无部门，请先添加部门字典。
                </span>
              ) : (
                form.departments.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[11px] leading-4 text-foreground"
                  >
                    {item}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`删除部门 ${item}`}
                      className="size-4 text-muted-foreground hover:bg-transparent hover:text-status-overdue"
                      onClick={() => removeDepartment(item)}
                    >
                      <X className="size-3" />
                    </Button>
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-numbering">编号规则</Label>
            <Input
              id="settings-numbering"
              value={form.numberingRule}
              className="tnum"
              placeholder="RD-{年份}-{序号}"
              onChange={(event) => patch({ numberingRule: event.target.value })}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              默认 RD-{'{年份}'}-{'{序号}'}，项目、实验与资料编号沿用同一规则。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="settings-stale">长期未更新提醒（天）</Label>
              <Input
                id="settings-stale"
                type="number"
                min={0}
                value={form.reminderStaleDays}
                className="tnum"
                onChange={(event) => patch({ reminderStaleDays: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-pending">待补资料提醒（天）</Label>
              <Input
                id="settings-pending"
                type="number"
                min={0}
                value={form.reminderPendingDays}
                className="tnum"
                onChange={(event) => patch({ reminderPendingDays: event.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>核心团队人员</Label>
            <AppUserMultiSelect
              value={form.coreTeamUserIds}
              placeholder="选择核心团队人员"
              onChange={(ids: string[]) => patch({ coreTeamUserIds: ids })}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              核心团队是「核心团队」密级保密资料的默认授权范围（GOV-02）。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-backup-policy">备份策略</Label>
            <Textarea
              id="settings-backup-policy"
              rows={2}
              value={form.backupPolicy}
              placeholder="如：每日自动全量备份 + 每小时增量备份"
              onChange={(event) => patch({ backupPolicy: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-rpo">RPO</Label>
            <Input
              id="settings-rpo"
              value={form.backupRpo}
              placeholder="如：≤1 小时"
              onChange={(event) => patch({ backupRpo: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-rto">RTO</Label>
            <Input
              id="settings-rto"
              value={form.backupRto}
              placeholder="如：≤4 小时"
              onChange={(event) => patch({ backupRto: event.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="settings-retention">保留策略</Label>
            <Input
              id="settings-retention"
              value={form.retentionPolicy}
              placeholder="如：研发记录永久保留，附件保留 10 年"
              onChange={(event) => patch({ retentionPolicy: event.target.value })}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="备份与恢复说明"
        description="GOV-08：数据库、文件、配置及版本记录一并备份，恢复时按 RPO/RTO 目标执行。"
      >
        <div className="space-y-3">
          <FieldList columns={3} items={backupItems} />
          <div className="flex items-start gap-2 rounded-sm border border-border bg-muted/40 px-3 py-2.5">
            <DatabaseBackup className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              备份范围包含项目档案、实验记录、附件文件、模板与系统配置，以及全部版本与修订记录。
              备份任务由平台侧执行，本页仅维护备份策略与目标参数，不能在此触发真实备份或恢复操作；
              需要演练恢复请联系系统管理员按备份窗口安排。
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
};

export default SettingsTab;
