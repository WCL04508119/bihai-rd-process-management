import type { ExperimentMetricField } from '@shared/api.interface';

export const formatDate = (value: string | null | undefined): string =>
  value ? value.slice(0, 10) : '—';

export const splitSampleCodes = (text: string): string[] =>
  text
    .split(/[,，、\s]+/)
    .map((item: string) => item.trim())
    .filter((item: string) => item.length > 0);

export interface MetricOption {
  key: string;
  label: string;
  unit: string | null;
}

export const collectMetricOptions = (
  fieldLists: (ExperimentMetricField[] | null | undefined)[],
): MetricOption[] => {
  const options = new Map<string, MetricOption>();
  fieldLists.forEach((fields) => {
    (fields ?? []).forEach((field) => {
      if (field.type !== 'number' || !field.key || options.has(field.key)) return;
      options.set(field.key, {
        key: field.key,
        label: field.label,
        unit: field.unit ?? null,
      });
    });
  });
  return [...options.values()];
};

export const metricValueText = (field: ExperimentMetricField): string => {
  const raw = field.value;
  if (raw === undefined || raw === null || raw === '') return '—';
  if (field.type === 'boolean') {
    if (raw === 'true') return '是';
    if (raw === 'false') return '否';
    return raw;
  }
  return field.unit ? `${raw} ${field.unit}` : raw;
};

export const truncateText = (text: string | null, max = 26): string => {
  if (!text) return '—';
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max)}…`;
};

export const isCustomMetric = (field: ExperimentMetricField): boolean =>
  field.key.startsWith('custom-');
