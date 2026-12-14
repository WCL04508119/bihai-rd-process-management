import { FlaskConical, Plus, Trash2 } from 'lucide-react';
import {
  EXPERIMENT_DATA_SOURCES,
  EXPERIMENT_DATA_SOURCE_LABELS,
  type ExperimentMetricField,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import EmptyState from '@client/src/components/common/EmptyState';
import { isCustomMetric } from './experimentUtils';

interface MetricFieldsEditorProps {
  fields: ExperimentMetricField[];
  onChange: (fields: ExperimentMetricField[]) => void;
}

const MetricFieldsEditor = ({ fields, onChange }: MetricFieldsEditorProps) => {
  const patchField = (key: string, patch: Partial<ExperimentMetricField>) => {
    onChange(fields.map((field) => (field.key === key ? { ...field, ...patch } : field)));
  };

  const removeField = (key: string) => {
    onChange(fields.filter((field) => field.key !== key));
  };

  const addCustomField = () => {
    onChange([
      ...fields,
      {
        key: `custom-${Date.now()}`,
        label: '',
        type: 'text',
        unit: '',
        value: '',
        origin: 'manual',
      },
    ]);
  };

  const renderValueControl = (field: ExperimentMetricField) => {
    if (field.type === 'select' && (field.options ?? []).length > 0) {
      return (
        <Select
          value={field.value ?? undefined}
          onValueChange={(next) => patchField(field.key, { value: next })}
        >
          <SelectTrigger className="h-9 w-full text-[12px]">
            <SelectValue placeholder="选择取值" />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    if (field.type === 'boolean') {
      return (
        <Select
          value={field.value ?? undefined}
          onValueChange={(next) => patchField(field.key, { value: next })}
        >
          <SelectTrigger className="h-9 w-full text-[12px]">
            <SelectValue placeholder="选择是 / 否" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">是</SelectItem>
            <SelectItem value="false">否</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    return (
      <Input
        type={field.type === 'number' ? 'number' : 'text'}
        inputMode={field.type === 'number' ? 'decimal' : undefined}
        className={`h-9 ${field.type === 'number' ? 'tnum' : ''}`}
        placeholder={field.type === 'number' ? '输入数值' : '输入取值'}
        value={field.value ?? ''}
        onChange={(event) => patchField(field.key, { value: event.target.value })}
      />
    );
  };

  return (
    <div className="space-y-3">
      {fields.length === 0 ? (
        <EmptyState
          compact
          icon={FlaskConical}
          title="尚未选择实验模板"
          description="选择实验模板后可自动带出指标字段与判定规则，也可以直接手工添加自定义指标行。"
        />
      ) : (
        <ul className="space-y-2">
          {fields.map((field) => {
            const custom = isCustomMetric(field);
            return (
              <li key={field.key} className="rounded-md border border-border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    {custom ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          className="h-8 max-w-[220px] text-[12px]"
                          placeholder="自定义指标名称"
                          value={field.label}
                          onChange={(event) =>
                            patchField(field.key, { label: event.target.value })
                          }
                        />
                        <Input
                          className="h-8 w-[92px] text-[12px]"
                          placeholder="单位"
                          value={field.unit ?? ''}
                          onChange={(event) => patchField(field.key, { unit: event.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[13px] font-medium text-foreground">
                          {field.label}
                        </span>
                        {field.required ? (
                          <span className="text-status-overdue">*</span>
                        ) : null}
                        {field.unit ? (
                          <span className="tnum text-[11px] text-muted-foreground">
                            {field.unit}
                          </span>
                        ) : null}
                      </div>
                    )}
                    {field.refRange || field.qualifiedRule || field.help ? (
                      <div className="text-[11px] leading-relaxed text-muted-foreground">
                        {field.refRange ? (
                          <span className="tnum">参考范围 {field.refRange}</span>
                        ) : null}
                        {field.refRange && (field.qualifiedRule || field.help) ? ' · ' : null}
                        {field.qualifiedRule ? <span>判定 {field.qualifiedRule}</span> : null}
                        {field.qualifiedRule && field.help ? ' · ' : null}
                        {field.help ? <span>{field.help}</span> : null}
                      </div>
                    ) : null}
                  </div>
                  {custom ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`删除自定义指标 ${field.label || '未命名'}`}
                      className="size-7 text-muted-foreground"
                      onClick={() => removeField(field.key)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  ) : null}
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_150px]">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">数值</Label>
                    {renderValueControl(field)}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">数据来源</Label>
                    <Select
                      value={field.origin ?? 'manual'}
                      onValueChange={(next) => {
                        const origin = EXPERIMENT_DATA_SOURCES.find((item) => item === next);
                        if (origin) patchField(field.key, { origin });
                      }}
                    >
                      <SelectTrigger className="h-9 w-full text-[12px]">
                        <SelectValue placeholder="选择来源" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPERIMENT_DATA_SOURCES.map((source) => (
                          <SelectItem key={source} value={source}>
                            {EXPERIMENT_DATA_SOURCE_LABELS[source]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Button type="button" variant="outline" size="sm" className="w-full border-dashed" onClick={addCustomField}>
        <Plus className="size-3.5" />
        添加自定义指标
      </Button>
    </div>
  );
};

export default MetricFieldsEditor;
