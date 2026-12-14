import { Link } from 'react-router-dom';
import { Pencil, RefreshCw } from 'lucide-react';
import {
  ARCHIVE_STATUS_LABELS,
  type ArchiveRecord,
} from '@shared/api.interface';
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
import { archiveStatusTone } from './archiveUtils';

interface ArchiveClosureTableProps {
  rows: ArchiveRecord[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onView: (archive: ArchiveRecord) => void;
  onEdit: (archive: ArchiveRecord) => void;
}

const HEAD_CLASS = 'h-9 px-3 text-[11px] font-medium text-muted-foreground';

const ArchiveClosureTable = ({
  rows,
  isLoading,
  isError,
  onRetry,
  onView,
  onEdit,
}: ArchiveClosureTableProps) => {
  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <div className="text-[13px] text-foreground">结题归档记录加载失败</div>
        <p className="max-w-md text-[12px] text-muted-foreground">
          服务暂时无法返回归档记录，请重试；若持续失败请联系系统管理员核对数据库连接。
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
          <TableHead className={HEAD_CLASS}>结题报告</TableHead>
          <TableHead className={HEAD_CLASS}>结题日期</TableHead>
          <TableHead className={HEAD_CLASS}>技术成熟情况</TableHead>
          <TableHead className={HEAD_CLASS}>状态</TableHead>
          <TableHead className={HEAD_CLASS}>附件</TableHead>
          <TableHead className={`${HEAD_CLASS} text-right`}>操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <SkeletonRows columns={8} />
        ) : (
          rows.map((archive) => (
            <TableRow key={archive.id}>
              <TableCell className="px-3 py-2">
                <span className="doc-code">{archive.archiveNo}</span>
              </TableCell>
              <TableCell className="max-w-[200px] px-3 py-2 text-[12px]">
                <Link
                  to={`/projects/${archive.projectId}`}
                  className="flex items-center gap-1.5 text-primary hover:underline"
                >
                  <span className="truncate">{archive.projectName ?? '项目'}</span>
                </Link>
                <span className="tnum text-[11px] text-muted-foreground">
                  {archive.projectCode ?? ''}
                </span>
              </TableCell>
              <TableCell
                className="max-w-[220px] truncate px-3 py-2 text-[12px] text-foreground"
                title={archive.title}
              >
                {archive.title}
              </TableCell>
              <TableCell className="tnum px-3 py-2 text-[12px]">
                {archive.closedAt ?? '未记录'}
              </TableCell>
              <TableCell className="px-3 py-2">
                {archive.maturity ? (
                  <StatusPill tone="neutral">{archive.maturity}</StatusPill>
                ) : (
                  <span className="text-[12px] text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="px-3 py-2">
                <StatusPill tone={archiveStatusTone(archive.status)}>
                  {ARCHIVE_STATUS_LABELS[archive.status]}
                </StatusPill>
              </TableCell>
              <TableCell className="tnum px-3 py-2 text-[12px]">
                {archive.fileCount} 份
              </TableCell>
              <TableCell className="px-3 py-2 text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => onView(archive)}
                  >
                    查看
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => onEdit(archive)}
                  >
                    <Pencil className="size-3.5" />
                    编辑
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
};

export default ArchiveClosureTable;
