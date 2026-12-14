import { Skeleton } from '@client/src/components/ui/skeleton';
import { TableCell, TableRow } from '@client/src/components/ui/table';

interface SkeletonRowsProps {
  columns: number;
  rows?: number;
}

/** 与真实表格同构的加载骨架行 */
const SkeletonRows = ({ columns, rows = 5 }: SkeletonRowsProps) => (
  <>
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <TableRow key={`skeleton-row-${rowIndex}`}>
        {Array.from({ length: columns }).map((__, cellIndex) => (
          <TableCell key={cellIndex} className="px-3 py-2">
            <Skeleton className="h-3.5 w-full" />
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

export default SkeletonRows;
