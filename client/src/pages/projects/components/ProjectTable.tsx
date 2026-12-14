import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { ProjectRecord } from '@shared/api.interface';
import {
  PROJECT_DOMAIN_LABELS,
  PROJECT_FLOW_TYPE_LABELS,
  PROJECT_STAGE_LABELS,
  PROJECT_STATUS_LABELS,
} from '@shared/api.interface';
import EmptyState from '@client/src/components/common/EmptyState';
import UserRefText from '@client/src/components/common/UserRefText';
import {
  StatusPill,
  projectStatusTone,
  stageTone,
} from '@client/src/components/common/StatusPill';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { PAGE_SIZE_OPTIONS } from './filters';
import { completenessBarClass, formatDate, formatRelativeDate } from './format';

interface ProjectTableProps {
  items: ProjectRecord[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const COLUMNS: string[] = [
  '项目编号',
  '项目名称',
  '来源类型',
  '领域 / 部门',
  '负责人',
  '当前阶段',
  '状态',
  '资料完整度',
  '未解决问题',
  '最近更新',
  '操作',
];

const HEAD_CLASS = 'whitespace-nowrap px-4 py-2.5 text-[11px] font-medium text-muted-foreground';
const CELL_CLASS = 'px-4 py-2.5 align-top';

const ProjectTable = ({
  items,
  total,
  page,
  pageSize,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onPageChange,
  onPageSizeChange,
}: ProjectTableProps) => {
  const totalPages: number = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section className="rounded-md border border-border bg-card">
      <div className="overflow-x-auto">
        <table
          aria-label="研发项目清单"
          className="w-full min-w-[1120px] border-collapse text-left text-[13px]"
        >
          <thead>
            <tr className="border-b border-border bg-muted/60">
              {COLUMNS.map((column: string) => (
                <th key={column} className={HEAD_CLASS}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              Array.from({ length: 8 }).map((_, index: number) => (
                <tr key={index}>
                  <td colSpan={COLUMNS.length} className="px-4 py-2.5">
                    <Skeleton className="h-4 w-full" />
                  </td>
                </tr>
              ))
            ) : null}

            {!isLoading && isError ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-8">
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <span className="text-[13px] text-muted-foreground">{errorMessage}</span>
                    <Button variant="outline" size="sm" onClick={onRetry}>
                      <RotateCcw />
                      重试
                    </Button>
                  </div>
                </td>
              </tr>
            ) : null}

            {!isLoading && !isError && items.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-6">
                  <EmptyState
                    title="没有符合条件的项目"
                    description="调整检索条件，或先登记一个新的研发项目档案。"
                    action={
                      <Button asChild size="sm">
                        <Link to="/projects/new">新建项目</Link>
                      </Button>
                    }
                  />
                </td>
              </tr>
            ) : null}

            {!isLoading && !isError
              ? items.map((project: ProjectRecord) => (
                  <tr
                    key={project.id}
                    className="transition-colors hover:bg-accent/60"
                  >
                    <td className={CELL_CLASS}>
                      <span className="doc-code">{project.code}</span>
                    </td>
                    <td className={`${CELL_CLASS} max-w-[280px]`}>
                      <Link
                        to={`/projects/${project.id}`}
                        className="block truncate text-[13px] font-medium text-foreground hover:text-primary"
                      >
                        {project.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        {project.product ? (
                          <span className="max-w-[160px] truncate">{project.product}</span>
                        ) : null}
                        {project.tags.slice(0, 3).map((tag: string) => (
                          <span
                            key={tag}
                            className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[10px] leading-4"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className={CELL_CLASS}>
                      <StatusPill
                        tone={project.flowType === 'ongoing' ? 'warning' : 'progress'}
                        dot={false}
                      >
                        {PROJECT_FLOW_TYPE_LABELS[project.flowType]}
                      </StatusPill>
                    </td>
                    <td className={CELL_CLASS}>
                      <div className="text-[12px] text-foreground">
                        {PROJECT_DOMAIN_LABELS[project.domain]}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {project.department}
                      </div>
                    </td>
                    <td className={`${CELL_CLASS} whitespace-nowrap text-[12px]`}>
                      <UserRefText id={project.ownerId} name={project.ownerName} />
                    </td>
                    <td className={CELL_CLASS}>
                      <StatusPill tone={stageTone(project.stage)} dot={false}>
                        {PROJECT_STAGE_LABELS[project.stage]}
                      </StatusPill>
                    </td>
                    <td className={CELL_CLASS}>
                      <StatusPill tone={projectStatusTone(project.status)} dot={false}>
                        {PROJECT_STATUS_LABELS[project.status]}
                      </StatusPill>
                    </td>
                    <td className={`${CELL_CLASS} w-[120px]`}>
                      <span className="tnum block text-[12px] text-foreground">
                        {project.completeness}%
                      </span>
                      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className={`block h-1 rounded-full ${completenessBarClass(project.completeness)}`}
                          style={{
                            width: `${Math.min(100, Math.max(0, project.completeness))}%`,
                          }}
                        />
                      </span>
                    </td>
                    <td className={`${CELL_CLASS} tnum text-[12px]`}>
                      <span className={project.openIssues > 0 ? 'text-status-warning' : 'text-muted-foreground'}>
                        {project.openIssues}
                      </span>
                    </td>
                    <td className={`${CELL_CLASS} whitespace-nowrap`}>
                      <span
                        className="tnum text-[12px] text-foreground"
                        title={formatDate(project.lastActivityAt ?? project.updatedAt)}
                      >
                        {formatRelativeDate(project.lastActivityAt ?? project.updatedAt)}
                      </span>
                    </td>
                    <td className={`${CELL_CLASS} whitespace-nowrap`}>
                      <Button asChild variant="ghost" size="sm" className="text-[12px]">
                        <Link to={`/projects/${project.id}`}>查看</Link>
                      </Button>
                    </td>
                  </tr>
                ))
              : null}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5">
        <div className="text-[12px] text-muted-foreground">
          共 <span className="tnum text-foreground">{total}</span> 个项目 · 第{' '}
          <span className="tnum text-foreground">{page}</span> /{' '}
          <span className="tnum text-foreground">{totalPages}</span> 页
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={String(pageSize)}
            onValueChange={(value: string) => onPageSizeChange(Number(value))}
          >
            <SelectTrigger size="sm" className="h-8 w-[104px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((size: number) => (
                <SelectItem key={size} value={String(size)}>
                  {size} 条/页
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isLoading}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft />
            上一页
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isLoading}
            onClick={() => onPageChange(page + 1)}
          >
            下一页
            <ChevronRight />
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ProjectTable;
