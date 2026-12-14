import { FlaskConical } from 'lucide-react';
import {
  EXPERIMENT_DATA_SOURCE_LABELS,
  type ExperimentMetricField,
} from '@shared/api.interface';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import EmptyState from '@client/src/components/common/EmptyState';
import { metricValueText } from './experimentUtils';

interface MetricValueTableProps {
  fields: ExperimentMetricField[] | null;
  emptyHint?: string;
}

const MetricValueTable = ({
  fields,
  emptyHint = '该实验未绑定指标模板，也没有手工补充的指标行。',
}: MetricValueTableProps) => {
  const rows = fields ?? [];

  if (rows.length === 0) {
    return <EmptyState compact icon={FlaskConical} title="暂无指标数据" description={emptyHint} />;
  }

  return (
    <div className="overflow-hidden rounded-md border border-border">
      <Table className="text-[12px]">
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className="h-8 px-3 text-[11px] text-muted-foreground">指标</TableHead>
            <TableHead className="h-8 px-3 text-[11px] text-muted-foreground">单位</TableHead>
            <TableHead className="h-8 px-3 text-[11px] text-muted-foreground">数值</TableHead>
            <TableHead className="h-8 px-3 text-[11px] text-muted-foreground">来源</TableHead>
            <TableHead className="h-8 px-3 text-[11px] text-muted-foreground">参考范围</TableHead>
            <TableHead className="h-8 px-3 text-[11px] text-muted-foreground">判定</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((field) => (
            <TableRow key={field.key} className="hover:bg-muted/40">
              <TableCell className="px-3 py-2 align-top">
                <div className="flex items-center gap-1 text-[12px] text-foreground">
                  {field.label}
                  {field.required ? <span className="text-status-overdue">*</span> : null}
                </div>
                {field.help ? (
                  <div className="mt-0.5 max-w-[260px] text-[11px] leading-relaxed text-muted-foreground">
                    {field.help}
                  </div>
                ) : null}
              </TableCell>
              <TableCell className="px-3 py-2 align-top text-[12px] text-muted-foreground">
                {field.unit || '—'}
              </TableCell>
              <TableCell className="tnum px-3 py-2 align-top text-[12px] text-foreground">
                {metricValueText(field)}
              </TableCell>
              <TableCell className="px-3 py-2 align-top text-[12px] text-muted-foreground">
                {field.origin ? EXPERIMENT_DATA_SOURCE_LABELS[field.origin] : '—'}
              </TableCell>
              <TableCell className="px-3 py-2 align-top text-[12px] text-muted-foreground">
                <span className="tnum">{field.refRange || '—'}</span>
              </TableCell>
              <TableCell className="max-w-[200px] px-3 py-2 align-top text-[12px] text-muted-foreground">
                <span className="whitespace-normal">{field.qualifiedRule || '—'}</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default MetricValueTable;
