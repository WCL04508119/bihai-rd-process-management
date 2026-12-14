import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  PROJECT_DOMAINS,
  PROJECT_DOMAIN_LABELS,
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY_LABELS,
  TEMPLATE_FIELD_TYPES,
  type CreateTemplateRequest,
  type ProjectDomain,
  type TemplateCategory,
  type TemplateField,
  type TemplateFieldType,
  type TemplateRecord,
} from '@shared/api.interface';
import { createTemplate, updateTemplate } from '@client/src/api/lab';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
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

const FIELD_TYPE_LABELS: Record<TemplateFieldType, string> = {
  text: '文本',
  number: '数值',
  select: '单选',
  boolean: '布尔',
};

const createEmptyField = (): TemplateField => ({
  key: '',
  label: '',
  type: 'text',
  required: false,
});

interface TemplateFormState {
  name: string;
  domain: ProjectDomain;
  category: TemplateCategory;
  description: string;
  fields: TemplateField[];
}

const EMPTY_FORM: TemplateFormState = {
  name: '',
  domain: 'coating',
  category: 'experiment',
  description: '',
  fields: [],
};

const toFormState = (template: TemplateRecord | null): TemplateFormState => {
  if (!template) return { ...EMPTY_FORM, fields: [createEmptyField()] };
  return {
    name: template.name,
    domain: template.domain,
    category: template.category,
    description: template.description ?? '',
    fields: template.fields.length > 0 ? template.fields : [createEmptyField()],
  };
};

interface TemplateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: TemplateRecord | null;
  onSaved: () => void;
}

const TemplateFormDialog = ({ open, onOpenChange, template, onSaved }: TemplateFormDialogProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TemplateFormState>(EMPTY_FORM);

  useEffect(() => {
    if (open) setForm(toFormState(template));
  }, [open, template]);

  const patchField = (index: number, next: Partial<TemplateField>) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.map((field, current) =>
        current === index ? { ...field, ...next } : field,
      ),
    }));
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setForm((prev) => {
      if (target < 0 || target >= prev.fields.length) return prev;
      const next = [...prev.fields];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, fields: next };
    });
  };

  const removeField = (index: number) => {
    setForm((prev) => ({ ...prev, fields: prev.fields.filter((_, i) => i !== index) }));
  };

  const addField = () => {
    setForm((prev) => ({ ...prev, fields: [...prev.fields, createEmptyField()] }));
  };

  const mutation = useMutation({
    mutationFn: (body: CreateTemplateRequest) =>
      template ? updateTemplate(template.id, body) : createTemplate(body),
    retry: false,
    onSuccess: async () => {
      toast.success(template ? '模板已保存，版本号已升一级' : '模板已创建');
      await queryClient.invalidateQueries({ queryKey: ['templates'] });
      onSaved();
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '保存失败')),
  });

  const submit = () => {
    if (!form.name.trim()) {
      toast.error('请填写模板名称');
      return;
    }
    const cleaned = form.fields.filter(
      (field) => field.key.trim().length > 0 || field.label.trim().length > 0,
    );
    if (cleaned.length === 0) {
      toast.error('模板至少需要配置一个字段');
      return;
    }
    const keys = new Set<string>();
    for (const field of cleaned) {
      if (!field.key.trim() || !field.label.trim()) {
        toast.error('每个字段都需要填写字段标识与字段名称');
        return;
      }
      if (keys.has(field.key.trim())) {
        toast.error(`字段标识重复：${field.key.trim()}`);
        return;
      }
      keys.add(field.key.trim());
    }
    mutation.mutate({
      name: form.name.trim(),
      domain: form.domain,
      category: form.category,
      description: form.description.trim(),
      fields: cleaned.map((field) => ({
        ...field,
        key: field.key.trim(),
        label: field.label.trim(),
        unit: field.unit?.trim() || undefined,
        refRange: field.refRange?.trim() || undefined,
        qualifiedRule: field.qualifiedRule?.trim() || undefined,
        help: field.help?.trim() || undefined,
        options: field.type === 'select' ? field.options ?? [] : undefined,
      })),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{template ? `编辑模板 · ${template.name}` : '新建记录模板'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="template-name">名称 *</Label>
              <Input
                id="template-name"
                value={form.name}
                placeholder="如：环氧富锌底漆实验指标模板"
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-domain">领域 *</Label>
              <Select
                value={form.domain}
                onValueChange={(value: string) =>
                  setForm((prev) => ({ ...prev, domain: value as ProjectDomain }))
                }
              >
                <SelectTrigger id="template-domain">
                  <SelectValue placeholder="选择领域" />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_DOMAINS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {PROJECT_DOMAIN_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-category">类别 *</Label>
              <Select
                value={form.category}
                onValueChange={(value: string) =>
                  setForm((prev) => ({ ...prev, category: value as TemplateCategory }))
                }
              >
                <SelectTrigger id="template-category">
                  <SelectValue placeholder="选择类别" />
                </SelectTrigger>
                <SelectContent>
                  {TEMPLATE_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {TEMPLATE_CATEGORY_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="template-description">说明</Label>
              <Textarea
                id="template-description"
                rows={2}
                value={form.description}
                placeholder="说明该模板的适用阶段与使用场景"
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, description: event.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-medium text-foreground">指标字段</div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  字段顺序即实验记录中的展示顺序；保存时按当前顺序写入模板版本。
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={addField}>
                <Plus className="size-3.5" />
                增加字段
              </Button>
            </div>

            <div className="space-y-2">
              {form.fields.map((field, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-sm border border-border bg-muted/20 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tnum text-[11px] text-muted-foreground">
                      字段 {index + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        aria-label={`上移字段 ${index + 1}`}
                        disabled={index === 0}
                        onClick={() => moveField(index, -1)}
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        aria-label={`下移字段 ${index + 1}`}
                        disabled={index === form.fields.length - 1}
                        onClick={() => moveField(index, 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7 text-muted-foreground hover:text-status-overdue"
                        aria-label={`删除字段 ${index + 1}`}
                        onClick={() => removeField(index)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">字段标识（英文 key）*</Label>
                      <Input
                        value={field.key}
                        className="h-8 font-mono text-[12px]"
                        placeholder="solid_content"
                        aria-label={`字段 ${index + 1} 标识`}
                        onChange={(event) => patchField(index, { key: event.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">字段名称 *</Label>
                      <Input
                        value={field.label}
                        className="h-8 text-[12px]"
                        placeholder="固含量"
                        aria-label={`字段 ${index + 1} 名称`}
                        onChange={(event) => patchField(index, { label: event.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">类型</Label>
                      <Select
                        value={field.type}
                        onValueChange={(value: string) =>
                          patchField(index, { type: value as TemplateFieldType })
                        }
                      >
                        <SelectTrigger
                          className="h-8 text-[12px]"
                          aria-label={`字段 ${index + 1} 类型`}
                        >
                          <SelectValue placeholder="类型" />
                        </SelectTrigger>
                        <SelectContent>
                          {TEMPLATE_FIELD_TYPES.map((item) => (
                            <SelectItem key={item} value={item}>
                              {FIELD_TYPE_LABELS[item]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">单位</Label>
                      <Input
                        value={field.unit ?? ''}
                        className="h-8 text-[12px]"
                        placeholder="% / MPa"
                        aria-label={`字段 ${index + 1} 单位`}
                        onChange={(event) => patchField(index, { unit: event.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">精度（小数位）</Label>
                      <Input
                        type="number"
                        min={0}
                        value={field.precision ?? ''}
                        className="tnum h-8 text-[12px]"
                        aria-label={`字段 ${index + 1} 精度`}
                        onChange={(event) =>
                          patchField(index, {
                            precision:
                              event.target.value === '' ? undefined : Number(event.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="flex items-end gap-2 pb-1.5">
                      <Checkbox
                        id={`field-required-${index}`}
                        checked={field.required === true}
                        onCheckedChange={(checked) =>
                          patchField(index, { required: checked === true })
                        }
                      />
                      <Label
                        htmlFor={`field-required-${index}`}
                        className="text-[11px] text-muted-foreground"
                      >
                        必填字段
                      </Label>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">参考范围</Label>
                      <Input
                        value={field.refRange ?? ''}
                        className="h-8 text-[12px]"
                        placeholder="65 ~ 75"
                        aria-label={`字段 ${index + 1} 参考范围`}
                        onChange={(event) => patchField(index, { refRange: event.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">合格判定规则</Label>
                      <Input
                        value={field.qualifiedRule ?? ''}
                        className="h-8 text-[12px]"
                        placeholder="≥ 65 判合格"
                        aria-label={`字段 ${index + 1} 合格判定规则`}
                        onChange={(event) =>
                          patchField(index, { qualifiedRule: event.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">字段说明</Label>
                      <Input
                        value={field.help ?? ''}
                        className="h-8 text-[12px]"
                        placeholder="填写口径与注意事项"
                        aria-label={`字段 ${index + 1} 说明`}
                        onChange={(event) => patchField(index, { help: event.target.value })}
                      />
                    </div>

                    {field.type === 'select' ? (
                      <div className="space-y-1 sm:col-span-3">
                        <Label className="text-[11px] text-muted-foreground">
                          选项（逗号分隔）
                        </Label>
                        <Input
                          value={(field.options ?? []).join('，')}
                          className="h-8 text-[12px]"
                          placeholder="合格，待复检，不合格"
                          aria-label={`字段 ${index + 1} 选项`}
                          onChange={(event) =>
                            patchField(index, {
                              options: event.target.value
                                .split(/[,，、]/)
                                .map((item) => item.trim())
                                .filter((item) => item.length > 0),
                            })
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-sm border border-status-warning/30 bg-status-warning/5 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            模板按版本保存，历史实验记录保留其创建时的字段配置，不受本次修改影响（AC-08）。
            {template
              ? ` 保存后版本号由 v${template.version} 升为 v${template.version + 1}。`
              : ' 新建模板初始版本为 v1。'}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? '保存中…' : template ? '保存并升版本' : '创建模板'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TemplateFormDialog;
