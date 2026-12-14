import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CORE_CATEGORIES,
  CORE_CATEGORY_LABELS,
  VISIBILITIES,
  VISIBILITY_LABELS,
  type CoreCategory,
  type CoreDocRecord,
  type CreateCoreDocRequest,
  type Visibility,
} from '@shared/api.interface';
import { createCoreDoc, updateCoreDoc } from '@client/src/api/assets';
import { getApiErrorMessage } from '@client/src/api/client';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import { AppUserMultiSelect } from '@client/src/components/common/AppUserSelect';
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

interface CoreDocFormState {
  title: string;
  category: CoreCategory;
  projectId: string | null;
  summary: string;
  content: string;
  visibility: Visibility;
  allowedUserIds: string[];
  fileNote: string;
}

const EMPTY_FORM: CoreDocFormState = {
  title: '',
  category: 'formula',
  projectId: null,
  summary: '',
  content: '',
  visibility: 'core_team',
  allowedUserIds: [],
  fileNote: '',
};

const toFormState = (doc: CoreDocRecord | null): CoreDocFormState => {
  if (!doc) return { ...EMPTY_FORM };
  return {
    title: doc.title,
    category: doc.category,
    projectId: doc.projectId,
    summary: doc.summary ?? '',
    content: doc.content ?? '',
    visibility: doc.visibility,
    allowedUserIds: doc.allowedUserIds,
    fileNote: doc.fileNote ?? '',
  };
};

interface CoreDocFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doc: CoreDocRecord | null;
  onSaved: () => void;
}

const CoreDocFormDialog = ({ open, onOpenChange, doc, onSaved }: CoreDocFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CoreDocFormState>(EMPTY_FORM);

  useEffect(() => {
    if (open) setForm(toFormState(doc));
  }, [open, doc]);

  const patch = (next: Partial<CoreDocFormState>) => setForm((prev) => ({ ...prev, ...next }));

  const mutation = useMutation({
    mutationFn: (payload: CreateCoreDocRequest) =>
      doc ? updateCoreDoc(doc.id, payload) : createCoreDoc(payload),
    retry: false,
    onSuccess: async () => {
      toast.success(doc ? '保密资料已更新' : '保密资料已创建');
      await queryClient.invalidateQueries({ queryKey: ['core-docs'] });
      if (doc) {
        await queryClient.invalidateQueries({ queryKey: ['core-doc', doc.id] });
      }
      onSaved();
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '保存失败')),
  });

  const submit = () => {
    if (!form.title.trim()) {
      toast.error('请填写资料标题');
      return;
    }
    const payload: CreateCoreDocRequest = {
      title: form.title.trim(),
      category: form.category,
      projectId: form.projectId,
      summary: form.summary.trim(),
      content: form.content.trim(),
      visibility: form.visibility,
      allowedUserIds: form.visibility === 'core_team' ? form.allowedUserIds : [],
      fileNote: form.fileNote.trim(),
    };
    mutation.mutate(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{doc ? '编辑保密资料' : '新建保密资料'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="core-doc-title">标题 *</Label>
              <Input
                id="core-doc-title"
                value={form.title}
                placeholder="如：环氧富锌底漆配方（V3）"
                onChange={(event) => patch({ title: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="core-doc-category">类别 *</Label>
              <Select
                value={form.category}
                onValueChange={(value: string) => patch({ category: value as CoreCategory })}
              >
                <SelectTrigger id="core-doc-category">
                  <SelectValue placeholder="选择类别" />
                </SelectTrigger>
                <SelectContent>
                  {CORE_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {CORE_CATEGORY_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>关联项目</Label>
              <ProjectSelect
                value={form.projectId}
                onChange={(value: string) => patch({ projectId: value })}
                placeholder="可不关联项目"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="core-doc-visibility">查看范围</Label>
              <Select
                value={form.visibility}
                onValueChange={(value: string) => patch({ visibility: value as Visibility })}
              >
                <SelectTrigger id="core-doc-visibility">
                  <SelectValue placeholder="选择查看范围" />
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
            <Label htmlFor="core-doc-summary">摘要</Label>
            <Textarea
              id="core-doc-summary"
              rows={2}
              value={form.summary}
              placeholder="一句话说明适用范围与关键指标"
              onChange={(event) => patch({ summary: event.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="core-doc-content">正文</Label>
            <Textarea
              id="core-doc-content"
              rows={8}
              value={form.content}
              className="font-mono text-[12px] leading-relaxed"
              placeholder="配方比例、工艺参数、判定标准等核心内容"
              onChange={(event) => patch({ content: event.target.value })}
            />
          </div>

          {form.visibility === 'core_team' ? (
            <div className="space-y-1.5">
              <Label>允许查看人员</Label>
              <AppUserMultiSelect
                value={form.allowedUserIds}
                placeholder="选择核心团队成员"
                onChange={(ids: string[]) => patch({ allowedUserIds: ids })}
              />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                仅「核心团队」密级需要指定人员；未指定时按系统管理中的核心团队名单授权。
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="core-doc-file-note">附件说明</Label>
            <Input
              id="core-doc-file-note"
              value={form.fileNote}
              placeholder="如：正式文件存放于共享盘 /RD/核心配方 目录"
              onChange={(event) => patch({ fileNote: event.target.value })}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CoreDocFormDialog;
