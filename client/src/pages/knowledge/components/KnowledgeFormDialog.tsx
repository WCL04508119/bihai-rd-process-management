import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  KNOWLEDGE_CATEGORIES,
  KNOWLEDGE_CATEGORY_LABELS,
  VISIBILITIES,
  VISIBILITY_LABELS,
  type CreateKnowledgeRequest,
  type KnowledgeCategory,
  type KnowledgeRecord,
  type Visibility,
} from '@shared/api.interface';
import { createKnowledge, updateKnowledge } from '@client/src/api/assets';
import { getApiErrorMessage } from '@client/src/api/client';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';

interface KnowledgeFormState {
  title: string;
  category: KnowledgeCategory;
  tagsInput: string;
  summary: string;
  content: string;
  sourceProjectId: string | null;
  visibility: Visibility;
  changeReason: string;
}

const EMPTY_FORM: KnowledgeFormState = {
  title: '',
  category: 'document',
  tagsInput: '',
  summary: '',
  content: '',
  sourceProjectId: null,
  visibility: 'all',
  changeReason: '',
};

const toFormState = (record: KnowledgeRecord | null, seed: KnowledgeRecord | null): KnowledgeFormState => {
  const source = record ?? seed;
  if (!source) return { ...EMPTY_FORM };
  return {
    title: record ? source.title : `${source.title}（新版本）`,
    category: source.category,
    tagsInput: source.tags.join('，'),
    summary: source.summary ?? '',
    content: source.content ?? '',
    sourceProjectId: source.sourceProjectId,
    visibility: source.visibility,
    changeReason: '',
  };
};

const parseTags = (input: string): string[] => {
  const seen = new Set<string>();
  input
    .split(/[,，、]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .forEach((item) => seen.add(item));
  return Array.from(seen);
};

interface KnowledgeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: KnowledgeRecord | null;
  seed: KnowledgeRecord | null;
  onSaved: () => void;
}

const KnowledgeFormDialog = ({
  open,
  onOpenChange,
  record,
  seed,
  onSaved,
}: KnowledgeFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<KnowledgeFormState>(EMPTY_FORM);

  useEffect(() => {
    if (open) setForm(toFormState(record, seed));
  }, [open, record, seed]);

  const patch = (next: Partial<KnowledgeFormState>) => setForm((prev) => ({ ...prev, ...next }));

  const mutation = useMutation({
    mutationFn: (body: CreateKnowledgeRequest) => {
      if (!record) return createKnowledge(body);
      return updateKnowledge(record.id, { ...body, version: record.version + 1 });
    },
    retry: false,
    onSuccess: async () => {
      toast.success(record ? '知识已更新，版本号已升一级' : '知识已沉淀');
      await queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      onSaved();
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '保存失败')),
  });

  const submit = () => {
    if (!form.title.trim()) {
      toast.error('请填写标题');
      return;
    }
    if (record && !form.changeReason.trim()) {
      toast.error('升版本需要填写变更说明');
      return;
    }
    const baseSummary = form.summary.trim();
    const summary =
      record && form.changeReason.trim()
        ? `${baseSummary}\n\n〔v${record.version + 1} 变更说明〕${form.changeReason.trim()}`
        : baseSummary;
    mutation.mutate({
      title: form.title.trim(),
      category: form.category,
      tags: parseTags(form.tagsInput),
      summary,
      content: form.content.trim(),
      sourceProjectId: form.sourceProjectId,
      visibility: form.visibility,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {record ? '编辑知识（保存后升版本）' : seed ? '另存为新版本' : '沉淀知识'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="knowledge-title">标题 *</Label>
              <Input
                id="knowledge-title"
                value={form.title}
                placeholder="如：低温固化环氧涂料的固化剂选型经验"
                onChange={(event) => patch({ title: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="knowledge-category">类别 *</Label>
              <Select
                value={form.category}
                onValueChange={(value: string) => patch({ category: value as KnowledgeCategory })}
              >
                <SelectTrigger id="knowledge-category">
                  <SelectValue placeholder="选择类别" />
                </SelectTrigger>
                <SelectContent>
                  {KNOWLEDGE_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {KNOWLEDGE_CATEGORY_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="knowledge-tags">标签</Label>
              <Input
                id="knowledge-tags"
                value={form.tagsInput}
                placeholder="多个标签用逗号分隔"
                onChange={(event) => patch({ tagsInput: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>来源项目</Label>
              <ProjectSelect
                value={form.sourceProjectId}
                onChange={(value: string) => patch({ sourceProjectId: value })}
                placeholder="可选，关联来源项目"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="knowledge-visibility">可见范围</Label>
              <Select
                value={form.visibility}
                onValueChange={(value: string) => patch({ visibility: value as Visibility })}
              >
                <SelectTrigger id="knowledge-visibility">
                  <SelectValue placeholder="选择可见范围" />
                </SelectTrigger>
                <SelectContent>
                  {VISIBILITIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {VISIBILITY_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="knowledge-summary">摘要</Label>
            <Textarea
              id="knowledge-summary"
              rows={2}
              value={form.summary}
              placeholder="两句话说明可复用的结论"
              onChange={(event) => patch({ summary: event.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="knowledge-content">正文</Label>
            <Textarea
              id="knowledge-content"
              rows={8}
              value={form.content}
              placeholder="方法、参数、适用条件与注意事项"
              onChange={(event) => patch({ content: event.target.value })}
            />
          </div>

          {record ? (
            <div className="space-y-1.5 rounded-sm border border-status-warning/30 bg-status-warning/5 p-3">
              <Label htmlFor="knowledge-change-reason">变更说明 *</Label>
              <Textarea
                id="knowledge-change-reason"
                rows={2}
                value={form.changeReason}
                placeholder="说明本次修订的原因与影响"
                onChange={(event) => patch({ changeReason: event.target.value })}
              />
              <p className="tnum text-[11px] leading-relaxed text-muted-foreground">
                保存后版本由 v{record.version} 升为 v{record.version + 1}，变更说明会追加到摘要末尾。
              </p>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? '保存中…' : record ? '保存并升版本' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default KnowledgeFormDialog;
