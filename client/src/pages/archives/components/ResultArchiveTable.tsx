import { Link } from 'react-router-dom';
import { Eye, RefreshCw } from 'lucide-react';
import type { ArchiveRecord } from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { StatusPill } from '@client/src/components/common/StatusPill';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import SkeletonRows from './SkeletonRows';

interface ResultArchiveTableProps {
  rows: ArchiveRecord[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onView: (archive: ArchiveRecord) => void;
}

const HEAD_CLASS = 'h-9 px-3 text-[11px] font-medium text-muted-foreground';
const CELL_CLASS = 'px-3 py-2 text-[12px]';

const ResultArchiveTable = ({
  rows,
  isLoading,
  isError,
  onRetry,
  onView,
}: ResultArchiveTableProps) => {
  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <div className="text-[13px] text-foreground">成果档案加载失败</div>
        <p className="max-w-md text-[12px] text-muted-foreground">
          服务暂时无法返回成果档案，请重试；若持续失败请联系系统管理员核对数据库连接。
        </p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" />
          重新加载
        </Button>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={HEAD_CLASS}>归档编号</TableHead>
          <TableHead className={HEAD_CLASS}>项目</TableHead>
          <TableHead className={HEAD_CLASS}>成果版本</TableHead>
          <TableHead className={HEAD_CLASS}>成熟度</TableHead>
          <TableHead className={HEAD_CLASS}>归档类别</TableHead>
          <TableHead className={HEAD_CLASS}>知识产权信息</TableHead>
          <TableHead className={HEAD_CLASS}>商业化状态</TableHead>
          <TableHead className={HEAD_CLASS}>附件</TableHead>
          <TableHead className={`${HEAD_CLASS} text-right`}>操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <SkeletonRows columns={9} />
        ) : (
          rows.map((archive) => (
            <TableRow key={archive.id}>
              <TableCell className={CELL_CLASS}>
                <span className="doc-code">{archive.archiveNo}</span>
              </TableCell>
              <TableCell className={`${CELL_CLASS} max-w-[200px]`}>
                <Link
                  to={`/projects/${archive.projectId}`}
                  className="block truncate text-primary hover:underline"
                  title={archive.projectName ?? undefined}
                >
                  {archive.projectName ?? '项目'}
                </Link>
                <span className="tnum text-[11px] text-muted-foreground">
                  {archive.projectCode ?? ''}
                </span>
              </TableCell>
              <TableCell className={`${CELL_CLASS} tnum`}>
                {archive.resultVersion ?? '—'}
              </TableCell>
              <TableCell className={CELL_CLASS}>
                {archive.maturity ? (
                  <StatusPill tone="neutral">{archive.maturity}</StatusPill>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className={CELL_CLASS}>
                {archive.archiveCategory ?? (
                  <span className="text-muted-foreground">未分类</span>
                )}
              </TableCell>
              <TableCell className={`${CELL_CLASS} max-w-[180px]`}>
                <span className="line-clamp-2 text-muted-foreground">
                  {archive.ipInfo ?? '—'}
                </span>
              </TableCell>
              <TableCell className={`${CELL_CLASS} max-w-[160px]`}>
                <span className="line-clamp-2 text-muted-foreground">
                  {archive.commercialStatus ?? '—'}
                </span>
              </TableCell>
              <TableCell className={`${CELL_CLASS} tnum`}>{archive.fileCount} 份</TableCell>
              <TableCell className={`${CELL_CLASS} text-right`}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => onView(archive)}
                >
                  <Eye className="size-3.5" />
                  查看档案
                </Button>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
};

export default ResultArchiveTable;
