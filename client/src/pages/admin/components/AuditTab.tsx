import { Fragment, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, RotateCcw, Search } from 'lucide-react';
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_LABELS,
  type AuditAction,
  type AuditLogRecord,
} from '@shared/api.interface';
import { fetchAuditLogs } from '@client/src/api/assets';
import DateField from '@client/src/components/common/DateField';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import Pager from './Pager';

const PAGE_SIZE = 15;

const OBJECT_TYPES: { value: string; label: string }[] = [
  { value: 'project', label: '项目' },
  { value: 'experiment', label: '实验记录' },
  { value: 'file', label: '资料文件' },
  { value: 'core_doc', label: '核心资料' },
  { value: 'settings', label: '系统设置' },
  { value: 'template', label: '记录模板' },
  { value: 'sample', label: '样品批次' },
  { value: 'archive', label: '成果归档' },
  { value: 'account', label: '账号权限' },
  { value: 'knowledge', label: '知识资产' },
];

const objectTypeLabel = (value: string): string =>
  OBJECT_TYPES.find((item) => item.value === value)?.label ?? value;

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

const actionTone = (action: AuditAction): string => {
  if (action === 'delete') return 'text-status-overdue';
  if (action === 'create' || action === 'submit') return 'text-status-done';
  if (action === 'archive') return 'text-status-warning';
  if (action === 'view' || action === 'download') return 'text-muted-foreground';
  return 'text-status-inprogress';
};

const AuditTab = () => {
  const [objectType, setObjectType] = useState('all');
  const [action, setAction] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['audit-logs', objectType, action, keyword, from, to, page],
    queryFn: () =>
      fetchAuditLogs({
        objectType: objectType === 'all' ? undefined : objectType,
        action: action === 'all' ? undefined : (action as AuditAction),
        keyword: keyword.trim() || undefined,
        from: from ?? undefined,
        to: to ?? undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const logs: AuditLogRecord[] = data?.items ?? [];
  const total = data?.total ?? 0;

  const resetFilters = () => {
    setObjectType('all');
    setAction('all');
    setKeyword('');
    setFrom(null);
    setTo(null);
    setPage(1);
    setExpandedId(null);
  };

  return (
    <SectionCard
      title="数据留痕"
      description="创建、提交、修改、归档等关键动作均写入审计，可按对象、动作、关键词与日期区间追溯。"
      bodyClassName="space-y-3"
      actions={
        <Button size="sm" variant="ghost" className="gap-1.5" onClick={resetFilters}>
          <RotateCcw className="size-3.5" />
          重置筛选
        </Button>
      }
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <span className="text-[11px] text-muted-foreground">对象类型</span>
          <Select
            value={objectType}
            onValueChange={(value: string) => {
              setObjectType(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-36 text-[12px]" aria-label="按对象类型筛选">
              <SelectValue placeholder="全部对象" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部对象</SelectItem>
              {OBJECT_TYPES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-muted-foreground">动作</span>
          <Select
            value={action}
            onValueChange={(value: string) => {
              setAction(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-32 text-[12px]" aria-label="按动作筛选">
              <SelectValue placeholder="全部动作" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部动作</SelectItem>
              {AUDIT_ACTIONS.map((item) => (
                <SelectItem key={item} value={item}>
                  {AUDIT_ACTION_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-muted-foreground">关键词</span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={keyword}
              className="h-8 w-48 pl-8 text-[12px]"
              placeholder="对象名称 / 操作人"
              aria-label="审计关键词"
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-muted-foreground">开始日期</span>
          <DateField
            value={from}
            className="w-40"
            placeholder="不限"
            onChange={(value: string | null) => {
              setFrom(value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1">
          <span className="text-[11px] text-muted-foreground">结束日期</span>
          <DateField
            value={to}
            className="w-40"
            placeholder="不限"
            onChange={(value: string | null) => {
              setTo(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-6 py-10 text-center">
          <p className="text-[12px] text-muted-foreground">审计日志加载失败，请稍后重试。</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            重试
          </Button>
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          title="没有符合条件的审计记录"
          description="创建、提交、修改、归档都会写入审计；可放宽对象类型、动作或日期区间后重试。"
          compact
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-sm border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="h-8 w-8 px-2" />
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    时间
                  </TableHead>
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    动作
                  </TableHead>
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    对象类型
                  </TableHead>
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    对象
                  </TableHead>
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    字段摘要
                  </TableHead>
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    操作人
                  </TableHead>
                  <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                    原因
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const expanded = expandedId === log.id;
                  return (
                    <Fragment key={log.id}>
                      <TableRow className="h-10">
                        <TableCell className="px-2 py-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-6"
                            aria-label={`${expanded ? '收起' : '展开'}审计详情 ${log.objectLabel ?? log.objectType}`}
                            aria-expanded={expanded}
                            onClick={() => setExpandedId(expanded ? null : log.id)}
                          >
                            {expanded ? (
                              <ChevronDown className="size-3.5" />
                            ) : (
                              <ChevronRight className="size-3.5" />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell className="tnum px-3 py-2 text-[11px] text-muted-foreground">
                          {formatDateTime(log.createdAt)}
                        </TableCell>
                        <TableCell className={`px-3 py-2 text-[12px] ${actionTone(log.action)}`}>
                          {AUDIT_ACTION_LABELS[log.action]}
                        </TableCell>
                        <TableCell className="px-3 py-2 text-[11px] text-muted-foreground">
                          {objectTypeLabel(log.objectType)}
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate px-3 py-2 text-[12px]">
                          {log.objectLabel ?? log.objectId ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate px-3 py-2 text-[11px] text-muted-foreground">
                          {log.fieldSummary || '—'}
                        </TableCell>
                        <TableCell className="px-3 py-2 text-[12px] text-muted-foreground">
                          {log.operatorName ?? '—'}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate px-3 py-2 text-[11px] text-muted-foreground">
                          {log.reason || '—'}
                        </TableCell>
                      </TableRow>
                      {expanded ? (
                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                          <TableCell colSpan={8} className="px-3 py-3">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              <div className="space-y-1">
                                <div className="text-[11px] text-muted-foreground">旧值</div>
                                <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-sm border border-border bg-card p-2 font-mono text-[11px] leading-relaxed text-foreground">
                                  {log.oldValue || '—'}
                                </pre>
                              </div>
                              <div className="space-y-1">
                                <div className="text-[11px] text-muted-foreground">新值</div>
                                <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-sm border border-border bg-card p-2 font-mono text-[11px] leading-relaxed text-foreground">
                                  {log.newValue || '—'}
                                </pre>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pager page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
        </>
      )}
    </SectionCard>
  );
};

export default AuditTab;
