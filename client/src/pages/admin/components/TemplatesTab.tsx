import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import {
  PROJECT_DOMAIN_LABELS,
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY_LABELS,
  type TemplateRecord,
} from '@shared/api.interface';
import { fetchTemplates } from '@client/src/api/lab';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import TemplateFormDialog from './TemplateFormDialog';

const formatDate = (value: string | null): string => (value ? value.slice(0, 10) : '—');

const TemplatesTab = () => {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<TemplateRecord | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['templates', category],
    queryFn: () => fetchTemplates({ category: category === 'all' ? undefined : category }),
  });

  const templates: TemplateRecord[] = data ?? [];

  const openCreate = () => {
    setEditingTemplate(null);
    setFormOpen(true);
  };

  const openEdit = (template: TemplateRecord) => {
    setEditingTemplate(template);
    setFormOpen(true);
  };

  return (
    <SectionCard
      title="专业与指标模板"
      description="实验指标、涂料专业、阴保专业与验证模板按版本维护；历史实验记录保留创建时的字段配置。"
      bodyClassName="space-y-3"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={category} onValueChange={(value: string) => setCategory(value)}>
            <SelectTrigger className="h-8 w-44 text-[12px]" aria-label="按模板类别筛选">
              <SelectValue placeholder="全部类别" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类别</SelectItem>
              {TEMPLATE_CATEGORIES.map((item) => (
                <SelectItem key={item} value={item}>
                  {TEMPLATE_CATEGORY_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="size-3.5" />
            新建模板
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-sm border border-border px-3 py-2">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="ml-auto h-3 w-16" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-6 py-10 text-center">
          <p className="text-[12px] text-muted-foreground">模板加载失败，请稍后重试。</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            重试
          </Button>
        </div>
      ) : templates.length === 0 ? (
        <EmptyState
          title="还没有记录模板"
          description="模板定义实验记录的必填指标与判定规则，录入实验前先建立模板。"
          action={
            <Button size="sm" className="gap-1.5" onClick={openCreate}>
              <Plus className="size-3.5" />
              新建模板
            </Button>
          }
          compact
        />
      ) : (
        <div className="overflow-x-auto rounded-sm border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  名称
                </TableHead>
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  编号
                </TableHead>
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  领域
                </TableHead>
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  类别
                </TableHead>
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  版本
                </TableHead>
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  字段数
                </TableHead>
                <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                  更新时间
                </TableHead>
                <TableHead className="h-8 px-3 text-right text-[11px] font-medium text-muted-foreground">
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templates.map((template) => (
                <TableRow key={template.id} className="h-10">
                  <TableCell className="max-w-[240px] truncate px-3 py-2 text-[12px] font-medium">
                    {template.name}
                  </TableCell>
                  <TableCell className="doc-code px-3 py-2 text-[11px]">{template.code}</TableCell>
                  <TableCell className="px-3 py-2 text-[12px] text-muted-foreground">
                    {PROJECT_DOMAIN_LABELS[template.domain]}
                  </TableCell>
                  <TableCell className="px-3 py-2 text-[12px] text-muted-foreground">
                    {TEMPLATE_CATEGORY_LABELS[template.category]}
                  </TableCell>
                  <TableCell className="tnum px-3 py-2 text-[12px]">v{template.version}</TableCell>
                  <TableCell className="tnum px-3 py-2 text-[12px] text-muted-foreground">
                    {template.fields.length}
                  </TableCell>
                  <TableCell className="tnum px-3 py-2 text-[11px] text-muted-foreground">
                    {formatDate(template.updatedAt)}
                  </TableCell>
                  <TableCell className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-[11px]"
                      aria-label={`编辑模板 ${template.name}`}
                      onClick={() => openEdit(template)}
                    >
                      <Pencil className="size-3.5" />
                      编辑
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {templates.length > 0 ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          模板按版本保存：编辑后版本号 +1，历史实验记录继续保留原字段配置（AC-08）。
        </p>
      ) : null}

      <TemplateFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        template={editingTemplate}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['templates'] });
        }}
      />
    </SectionCard>
  );
};

export default TemplatesTab;
