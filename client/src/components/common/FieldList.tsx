import type { ReactNode } from 'react';

export interface FieldItem {
  label: string;
  value: ReactNode;
  span?: 1 | 2 | 3;
  mono?: boolean;
}

interface FieldListProps {
  items: FieldItem[];
  columns?: 1 | 2 | 3;
  className?: string;
}

const SPAN_CLASS: Record<number, string> = {
  1: 'sm:col-span-1',
  2: 'sm:col-span-2',
  3: 'sm:col-span-3',
};

const COLS_CLASS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
};

const FieldList = ({ items, columns = 2, className = '' }: FieldListProps) => (
  <dl className={`grid grid-cols-1 gap-x-5 gap-y-3 ${COLS_CLASS[columns]} ${className}`}>
    {items.map((item) => (
      <div key={item.label} className={`min-w-0 ${SPAN_CLASS[item.span ?? 1]}`}>
        <dt className="text-[11px] leading-4 text-muted-foreground">{item.label}</dt>
        <dd
          className={`mt-0.5 break-words text-[13px] leading-relaxed text-foreground ${
            item.mono ? 'tnum' : ''
          }`}
        >
          {item.value === null || item.value === undefined || item.value === '' ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            item.value
          )}
        </dd>
      </div>
    ))}
  </dl>
);

export default FieldList;
