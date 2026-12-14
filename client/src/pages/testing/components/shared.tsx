import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, TriangleAlert } from 'lucide-react';
import {
  QUALIFIED_RESULT_LABELS,
  QUALIFIED_RESULTS,
  SAMPLE_STATUSES,
  STANDARD_STATUSES,
  type QualifiedResult,
  type SampleStatus,
  type StandardStatus,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { TableCell, TableRow } from '@client/src/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';

export const PAGE_SIZE = 20;

export const ALL_VALUE = 'all';

export const formatDate = (value: string | null | undefined): string =>
  value ? value.slice(0, 10) : '—';

export const formatDateTime = (value: string | null | undefined): string =>
  value ? value.replace('T', ' ').slice(0, 16) : '—';

export const optionalText = (value: string): string | undefined =>
  value.trim() === '' ? undefined : value.trim();

export const toQualifiedResult = (value: string): QualifiedResult =>
  (QUALIFIED_RESULTS as readonly string[]).includes(value)
    ? (value as QualifiedResult)
    : 'unknown';

export const toStandardStatus = (value: string): StandardStatus =>
  (STANDARD_STATUSES as readonly string[]).includes(value)
    ? (value as StandardStatus)
    : 'valid';

export const toSampleStatus = (value: string): SampleStatus =>
  (SAMPLE_STATUSES as readonly string[]).includes(value)
    ? (value as SampleStatus)
    : 'produced';

export const useDebounced = <T,>(value: T, delay = 350): T => {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly FilterOption[];
  placeholder: string;
  className?: string;
  ariaLabel?: string;
}

export const FilterSelect = ({
  value,
  onChange,
  options,
  placeholder,
  className = 'w-[150px]',
  ariaLabel,
}: FilterSelectProps) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className={className} aria-label={ariaLabel ?? placeholder}>
      <SelectValue placeholder={placeholder} />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value={ALL_VALUE}>{placeholder}</SelectItem>
      {options.map((option: FilterOption) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

export const QUALIFIED_OPTIONS: FilterOption[] = QUALIFIED_RESULTS.map(
  (value: QualifiedResult) => ({ value, label: QUALIFIED_RESULT_LABELS[value] }),
);

export const errorText = '数据加载失败，请检查网络后重试';

interface TableSkeletonProps {
  rows?: number;
  cols: number;
}

export const TableSkeleton = ({ rows = 5, cols }: TableSkeletonProps) => (
  <>
    {Array.from({ length: rows }).map((_, rowIndex: number) => (
      <TableRow key={`skeleton-${rowIndex}`}>
        {Array.from({ length: cols }).map((__, colIndex: number) => (
          <TableCell key={`skeleton-cell-${rowIndex}-${colIndex}`} className="py-3">
            <Skeleton
              className={`h-3.5 ${colIndex === 0 ? 'w-24' : colIndex === 1 ? 'w-32' : 'w-16'}`}
            />
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export const Pager = ({ page, pageSize, total, onChange }: PagerProps) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5">
      <div className="tnum text-[12px] text-muted-foreground">
        共 {total} 条 · 第 {page} / {totalPages} 页
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="上一页"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft className="size-3.5" />
          上一页
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="下一页"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          下一页
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  );
};

interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export const ErrorState = ({ message = errorText, onRetry }: ErrorStateProps) => (
  <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border bg-muted/40 px-6 py-10 text-center">
    <div className="flex size-9 items-center justify-center rounded-md border border-border bg-card text-status-overdue">
      <TriangleAlert className="size-4" />
    </div>
    <div className="space-y-1">
      <div className="text-[13px] font-medium text-foreground">加载失败</div>
      <p className="text-[12px] text-muted-foreground">{message}</p>
    </div>
    <Button type="button" variant="outline" size="sm" onClick={onRetry}>
      <RefreshCw className="size-3.5" />
      重新加载
    </Button>
  </div>
);

interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export const FormField = ({
  label,
  required = false,
  hint,
  children,
  className = '',
}: FormFieldProps) => (
  <div className={`space-y-1.5 ${className}`}>
    <div className="text-[12px] font-medium text-foreground">
      {label}
      {required ? <span className="ml-0.5 text-status-overdue">*</span> : null}
    </div>
    {children}
    {hint ? <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p> : null}
  </div>
);

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export const FormSection = ({ title, description, children }: FormSectionProps) => (
  <section className="space-y-3 rounded-md border border-border bg-muted/30 p-3.5">
    <header className="space-y-0.5">
      <h3 className="text-[13px] font-medium text-foreground">{title}</h3>
      {description ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </header>
    {children}
  </section>
);

export const Toolbar = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-2">{children}</div>
);
