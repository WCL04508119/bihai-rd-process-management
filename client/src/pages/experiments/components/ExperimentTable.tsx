import { Link } from 'react-router-dom';
import { Copy, FlaskConical, Paperclip } from 'lucide-react';
import {
  EXPERIMENT_DATA_SOURCE_LABELS,
  PROJECT_STAGE_SHORT_LABELS,
  type ExperimentRecord,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import { StatusPill, stageTone } from '@client/src/components/common/StatusPill';
import EmptyState from '@client/src/components/common/EmptyState';
import { formatDate, truncateText } from './experimentUtils';

interface ExperimentTableProps {
  items: ExperimentRecord[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  isError: boolean;
  selectedIds: string[];
  onRetry: () => void;
  onToggleSelect: (id: string) => void;
  onCopyIteration: (id: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const HEAD_CLASS = 'h-8 px-3 text-[11px] font-normal text-muted-foreground';

const ExperimentTable = ({
  items,
  total,
  page,
  pageSize,
  isLoading,
  isError,
  selectedIds,
  onRetry,
  onToggleSelect,
  onCopyIteration,
  onPageChange,
  onPageSizeChange,
}: ExperimentTableProps) => {
  if (isLoading) {
    return (
      <div className="space-y-1.5 p-4">
        <Skeleton className="h-8 w-full" />
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-11 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12">
        <p className="text-[12px] text-muted-foreground">实验记录加载失败，请稍后重试。</p>
        <Button size="sm" variant="outline" onClick={onRetry}>
          重新加载
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon={FlaskConical}
          title="没有符合条件的实验记录"
          description="调整筛选条件，或新建一条实验记录开始记录试片数据与结论。"
          action={
            <Button asChild size="sm">
              <Link to="/experiments/new">新建实验</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <Table className="text-[12px]">
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className={`${HEAD_CLASS} w-9`}>
              <span className="sr-only">选择</span>
            </TableHead>
            <TableHead className={HEAD_CLASS}>实验编号</TableHead>
            <TableHead className={HEAD_CLASS}>标题</TableHead>
            <TableHead className={HEAD_CLASS}>项目</TableHead>
            <TableHead className={HEAD_CLASS}>阶段</TableHead>
            <TableHead className={HEAD_CLASS}>实验人</TableHead>
            <TableHead className={HEAD_CLASS}>发生日期</TableHead>
            <TableHead className={HEAD_CLASS}>数据来源</TableHead>
            <TableHead className={HEAD_CLASS}>结论摘要</TableHead>
            <TableHead className={HEAD_CLASS}>状态</TableHead>
            <TableHead className={HEAD_CLASS}>版本</TableHead>
            <TableHead className={HEAD_CLASS}>附件</TableHead>
            <TableHead className={`${HEAD_CLASS} text-right`}>操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const selected = selectedIds.includes(item.id);
            return (
              <TableRow
                key={item.id}
                className={`hover:bg-muted/40 ${selected ? 'bg-accent/40' : ''}`}
              >
                <TableCell className="px-3 py-2">
                  <Checkbox
                    checked={selected}
                    disabled={!selected && selectedIds.length >= 2}
                    aria-label={`选择实验 ${item.code} 用于对比`}
                    onCheckedChange={() => onToggleSelect(item.id)}
                  />
                </TableCell>
                <TableCell className="px-3 py-2">
                  <span className="doc-code">{item.code}</span>
                </TableCell>
                <TableCell className="max-w-[200px] px-3 py-2">
                  <Link
                    to={`/experiments/${item.id}`}
                    className="block truncate text-[12px] text-foreground transition-colors hover:text-primary"
                    title={item.title}
                  >
                    {item.title}
                  </Link>
                </TableCell>
                <TableCell className="max-w-[150px] px-3 py-2">
                  <div className="truncate text-muted-foreground" title={item.projectName ?? ''}>
                    {item.projectName ?? '—'}
                  </div>
                  {item.projectCode ? (
                    <div className="tnum text-[10px] text-muted-foreground/80">
                      {item.projectCode}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell className="px-3 py-2">
                  <StatusPill tone={stageTone(item.stage)} dot={false}>
                    {PROJECT_STAGE_SHORT_LABELS[item.stage]}
                  </StatusPill>
                </TableCell>
                <TableCell className="px-3 py-2 text-muted-foreground">
                  {item.experimenterName ?? '—'}
                </TableCell>
                <TableCell className="tnum px-3 py-2 text-muted-foreground">
                  {formatDate(item.occurredAt)}
                </TableCell>
                <TableCell className="px-3 py-2 text-muted-foreground">
                  {EXPERIMENT_DATA_SOURCE_LABELS[item.dataSource]}
                </TableCell>
                <TableCell className="max-w-[180px] px-3 py-2">
                  <span className="block truncate text-muted-foreground" title={item.conclusion ?? ''}>
                    {truncateText(item.conclusion, 22)}
                  </span>
                </TableCell>
                <TableCell className="px-3 py-2">
                  <StatusPill tone={item.status === 'submitted' ? 'progress' : 'neutral'}>
                    {item.status === 'submitted' ? '已提交' : '草稿'}
                  </StatusPill>
                </TableCell>
                <TableCell className="tnum px-3 py-2 text-muted-foreground">v{item.version}</TableCell>
                <TableCell className="px-3 py-2">
                  <span className="tnum inline-flex items-center gap-1 text-muted-foreground">
                    <Paperclip className="size-3" />
                    {item.fileCount}
                  </span>
                </TableCell>
                <TableCell className="px-3 py-2 text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11px]"
                    aria-label={`复制迭代 ${item.code}`}
                    onClick={() => onCopyIteration(item.id)}
                  >
                    <Copy className="size-3" />
                    复制迭代
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5">
        <div className="tnum text-[11px] text-muted-foreground">
          第 {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} 条 / 共{' '}
          {total} 条
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={String(pageSize)} onValueChange={(next) => onPageSizeChange(Number(next))}>
            <SelectTrigger className="h-8 w-[104px] text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[20, 50, 100].map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size} 条/页
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            上一页
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            disabled={page * pageSize >= total}
            onClick={() => onPageChange(page + 1)}
          >
            下一页
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ExperimentTable;
