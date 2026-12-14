import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { Link2, Pencil, RefreshCw } from 'lucide-react';
import {
  PLAN_STATUS_LABELS,
  type PlanRecord,
  type PlanStatus,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@client/src/components/ui/tooltip';
import { StatusPill, type Tone } from '@client/src/components/common/StatusPill';
import { AppUserText } from '@client/src/components/common/AppUserText';

interface PlansTableProps {
  rows: PlanRecord[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onEdit: (plan: PlanRecord) => void;
  onLinkProject: (plan: PlanRecord) => void;
}

const planTone = (status: PlanStatus): Tone => {
  if (status === 'in_progress') return 'progress';
  if (status === 'done') return 'success';
  return 'neutral';
};

const isOverdue = (plan: PlanRecord): boolean => {
  if (!plan.dueDate) return false;
  if (plan.status !== 'planned' && plan.status !== 'in_progress') return false;
  return dayjs(plan.dueDate).isBefore(dayjs(), 'day');
};

const HEAD_CLASS = 'h-9 px-3 text-[11px] font-medium text-muted-foreground';
const CELL_CLASS = 'px-3 py-2 text-[12px]';

const PlansTable = ({
  rows,
  isLoading,
  isError,
  onRetry,
  onEdit,
  onLinkProject,
}: PlansTableProps) => {
  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <div className="text-[13px] text-foreground">年度计划加载失败</div>
        <p className="max-w-md text-[12px] text-muted-foreground">
          服务暂时无法返回课题清单，请重试；若持续失败请联系系统管理员核对数据库连接。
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
          <TableHead className={HEAD_CLASS}>年度</TableHead>
          <TableHead className={HEAD_CLASS}>部门</TableHead>
          <TableHead className={HEAD_CLASS}>研发课题</TableHead>
          <TableHead className={HEAD_CLASS}>目标摘要</TableHead>
          <TableHead className={HEAD_CLASS}>负责人</TableHead>
          <TableHead className={HEAD_CLASS}>预计完成</TableHead>
          <TableHead className={HEAD_CLASS}>关联项目</TableHead>
          <TableHead className={HEAD_CLASS}>状态</TableHead>
          <TableHead className={`${HEAD_CLASS} text-right`}>操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading
          ? Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={`plan-skeleton-${index}`}>
                {Array.from({ length: 9 }).map((__, cellIndex) => (
                  <TableCell key={cellIndex} className={CELL_CLASS}>
                    <Skeleton className="h-3.5 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          : rows.map((plan) => {
              const overdue = isOverdue(plan);
              return (
                <TableRow key={plan.id}>
                  <TableCell className={`${CELL_CLASS} tnum`}>{plan.planYear}</TableCell>
                  <TableCell className={CELL_CLASS}>{plan.department}</TableCell>
                  <TableCell className={`${CELL_CLASS} max-w-[220px]`}>
                    <div className="truncate text-foreground" title={plan.topic}>
                      {plan.topic}
                    </div>
                    {plan.note ? (
                      <div className="truncate text-[11px] text-muted-foreground" title={plan.note}>
                        {plan.note}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className={`${CELL_CLASS} max-w-[240px]`}>
                    {plan.objective ? (
                      <span className="line-clamp-2 text-muted-foreground">{plan.objective}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className={CELL_CLASS}>
                    {plan.ownerId ? (
                      <AppUserText id={plan.ownerId} name={plan.ownerName ?? undefined} />
                    ) : (
                      <span className="text-muted-foreground">未指定</span>
                    )}
                  </TableCell>
                  <TableCell className={CELL_CLASS}>
                    {plan.dueDate ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            className={`tnum inline-flex items-center gap-1 ${
                              overdue ? 'text-status-overdue' : 'text-foreground'
                            }`}
                          >
                            {plan.dueDate}
                            {overdue ? <span className="text-[11px]">逾期</span> : null}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          {overdue
                            ? `已超过预计完成日期，当前状态：${PLAN_STATUS_LABELS[plan.status]}`
                            : '预计完成日期'}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <span className="text-muted-foreground">未设定</span>
                    )}
                  </TableCell>
                  <TableCell className={CELL_CLASS}>
                    {plan.projectId ? (
                      <Link
                        to={`/projects/${plan.projectId}`}
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <Link2 className="size-3.5" />
                        <span className="doc-code">{plan.projectCode ?? '项目'}</span>
                        <span className="max-w-[140px] truncate">{plan.projectName ?? ''}</span>
                      </Link>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">未关联</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => onLinkProject(plan)}
                        >
                          关联项目
                        </Button>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className={CELL_CLASS}>
                    <StatusPill tone={planTone(plan.status)}>
                      {PLAN_STATUS_LABELS[plan.status]}
                    </StatusPill>
                  </TableCell>
                  <TableCell className={`${CELL_CLASS} text-right`}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => onEdit(plan)}
                    >
                      <Pencil className="size-3.5" />
                      编辑
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
      </TableBody>
    </Table>
  );
};

export default PlansTable;
