import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, History } from 'lucide-react';
import type { AccessLogRecord, CoreDocRecord } from '@shared/api.interface';
import { fetchAccessLogs } from '@client/src/api/assets';
import { Button } from '@client/src/components/ui/button';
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

const PAGE_SIZE = 10;

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

const actionTone = (action: AccessLogRecord['action']): string =>
  action === 'download' ? 'text-status-warning' : 'text-status-inprogress';

interface AccessAuditPanelProps {
  docs: CoreDocRecord[];
}

const AccessAuditPanel = ({ docs }: AccessAuditPanelProps) => {
  const [expanded, setExpanded] = useState(false);
  const [docId, setDocId] = useState<string>('all');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['core-access-logs', docId, page],
    queryFn: () =>
      fetchAccessLogs({
        docId: docId === 'all' ? undefined : docId,
        page,
        pageSize: PAGE_SIZE,
      }),
    enabled: expanded,
  });

  const items: AccessLogRecord[] = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="rounded-md border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <History className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-[14px] font-medium text-foreground">访问审计</h2>
          <span className="text-[11px] text-muted-foreground">
            查看与下载均自动留痕，按资料可追溯
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          {expanded ? '收起' : '展开'}
        </Button>
      </header>

      {expanded ? (
        <div className="space-y-3 px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={docId}
              onValueChange={(value: string) => {
                setDocId(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-56 text-[12px]">
                <SelectValue placeholder="按资料筛选" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部资料</SelectItem>
                {docs.map((doc) => (
                  <SelectItem key={doc.id} value={doc.id}>
                    {doc.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="tnum text-[11px] text-muted-foreground">共 {total} 条记录</span>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-full" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex items-center justify-between gap-2 rounded-sm border border-dashed border-status-overdue/40 bg-status-overdue/5 px-3 py-4">
              <span className="text-[12px] text-muted-foreground">访问日志加载失败</span>
              <Button size="sm" variant="outline" onClick={() => void refetch()}>
                重试
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="rounded-sm border border-dashed border-border bg-muted/30 px-3 py-6 text-center text-[12px] text-muted-foreground">
              暂无访问记录；查看或下载保密资料后会自动写入。
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-sm border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                        资料名
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                        动作
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                        用户
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
                        时间
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((log) => (
                      <TableRow key={log.id} className="h-9">
                        <TableCell className="max-w-[260px] truncate px-3 py-2 text-[12px]">
                          {log.docTitle}
                        </TableCell>
                        <TableCell className={`px-3 py-2 text-[12px] ${actionTone(log.action)}`}>
                          {log.action === 'download' ? '下载' : '查看'}
                        </TableCell>
                        <TableCell className="px-3 py-2 text-[12px]">
                          {log.userName ?? '—'}
                        </TableCell>
                        <TableCell className="tnum px-3 py-2 text-[11px] text-muted-foreground">
                          {formatDateTime(log.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between">
                <span className="tnum text-[11px] text-muted-foreground">
                  第 {page} / {totalPages} 页
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    上一页
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
};

export default AccessAuditPanel;
