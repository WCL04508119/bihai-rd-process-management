export interface BarListItem {
  key: string;
  label: string;
  value: number;
}

interface BarListProps {
  items: BarListItem[];
  highlightMax?: boolean;
  emptyText?: string;
}

const BarList = ({ items, highlightMax = false, emptyText = '暂无数据' }: BarListProps) => {
  if (items.length === 0) {
    return <p className="py-4 text-[12px] text-muted-foreground">{emptyText}</p>;
  }

  const max: number = items.reduce((acc: number, item: BarListItem) => Math.max(acc, item.value), 0);
  const total: number = items.reduce((acc: number, item: BarListItem) => acc + item.value, 0);
  const maxCount: number = items.filter((item: BarListItem) => item.value === max).length;

  return (
    <ul className="space-y-3">
      {items.map((item: BarListItem) => {
        const isTop: boolean = highlightMax && max > 0 && item.value === max && maxCount === 1;
        const width: number =
          total > 0 ? Math.max(2, Math.round((item.value / total) * 100)) : 0;
        return (
          <li key={item.key} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3">
            <span className="truncate text-[12px] text-foreground" title={item.label}>
              {item.label}
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className={`block h-1.5 rounded-full ${isTop ? 'bg-highlight' : 'bg-primary'}`}
                style={{ width: `${width}%` }}
              />
            </span>
            <span className="tnum text-right text-[12px] text-foreground">{item.value}</span>
          </li>
        );
      })}
    </ul>
  );
};

export default BarList;
