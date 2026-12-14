import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, Pencil, ShieldCheck } from 'lucide-react';
import {
  CORE_CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type CoreDocRecord,
} from '@shared/api.interface';
import { downloadCoreDoc, fetchCoreDoc } from '@client/src/api/assets';
import { getApiErrorMessage } from '@client/src/api/client';
import FieldList from '@client/src/components/common/FieldList';
import { StatusPill } from '@client/src/components/common/StatusPill';
import { AppUserNames } from '@client/src/components/common/AppUserText';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

const saveTextFile = (title: string, content: string) => {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = `${title || '核心资料'}.txt`;
  anchor.click();
  URL.revokeObjectURL(objectUrl);
};

interface CoreDocDetailDialogProps {
  docId: string | null;
  onClose: () => void;
  onEdit: (doc: CoreDocRecord) => void;
  onAccessed: () => void;
}

const CoreDocDetailDialog = ({ docId, onClose, onEdit, onAccessed }: CoreDocDetailDialogProps) => {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['core-doc', docId ?? ''],
    queryFn: () => fetchCoreDoc(docId ?? ''),
    enabled: Boolean(docId),
  });

  useEffect(() => {
    if (data?.id) onAccessed();
  }, [data?.id, onAccessed]);

  const downloadMutation = useMutation({
    mutationFn: (id: string) => downloadCoreDoc(id),
    retry: false,
    onSuccess: async (result) => {
      if (result.url) {
        window.open(result.url, '_blank', 'noopener,noreferrer');
      } else if (result.content) {
        saveTextFile(result.title, result.content);
      } else {
        toast.error('服务端未返回可下载内容');
        return;
      }
      toast.success('已发起下载，本次访问已留痕');
      await queryClient.invalidateQueries({ queryKey: ['core-access-logs'] });
      await queryClient.invalidateQueries({ queryKey: ['core-docs'] });
      await queryClient.invalidateQueries({ queryKey: ['core-doc', result.id] });
      onAccessed();
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '下载失败')),
  });

  return (
    <Dialog open={Boolean(docId)} onOpenChange={(open: boolean) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{data ? data.title : '保密资料详情'}</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : isError || !data ? (
          <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-4 py-8 text-center">
            <p className="text-[12px] text-muted-foreground">
              资料加载失败，可能已超出您的授权范围。
            </p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              重试
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="doc-code text-[11px]">{data.code}</span>
              <StatusPill tone="neutral" dot={false}>
                {CORE_CATEGORY_LABELS[data.category]}
              </StatusPill>
              <StatusPill
                tone={data.visibility === 'core_team' ? 'danger' : 'highlight'}
                dot={false}
              >
                {VISIBILITY_LABELS[data.visibility]}
              </StatusPill>
              <span className="tnum text-[11px] text-muted-foreground">v{data.version}</span>
            </div>

            <FieldList
              columns={2}
              items={[
                { label: '关联项目', value: data.projectName ?? '—' },
                { label: '维护人', value: data.ownerName ?? '—' },
                { label: '最近更新', value: formatDateTime(data.updatedAt), mono: true },
                {
                  label: '查看 / 下载次数',
                  value: `${data.viewCount} / ${data.downloadCount}`,
                  mono: true,
                },
              ]}
            />

            <div className="space-y-1.5">
              <div className="text-[11px] text-muted-foreground">摘要</div>
              <p className="text-[13px] leading-relaxed text-foreground">
                {data.summary || '暂无摘要'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                允许查看人员
              </div>
              {data.allowedUserIds.length > 0 ? (
                <AppUserNames ids={data.allowedUserIds} />
              ) : (
                <p className="text-[12px] text-muted-foreground">
                  按「{VISIBILITY_LABELS[data.visibility]}」范围授权，未单独指定人员。
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-muted-foreground">正文</div>
              <div className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-sm border border-border bg-muted/30 p-3 text-[13px] leading-relaxed text-foreground">
                {data.content || '暂无正文内容'}
              </div>
            </div>

            {data.fileNote ? (
              <div className="space-y-1">
                <div className="text-[11px] text-muted-foreground">附件说明</div>
                <p className="break-words text-[12px] leading-relaxed text-foreground">
                  {data.fileNote}
                </p>
              </div>
            ) : null}

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              每次查看与下载都会写入访问审计，可在本页「访问审计」中核对。
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
          {data ? (
            <>
              <Button
                variant="ghost"
                className="gap-1.5"
                onClick={() => {
                  onEdit(data);
                  onClose();
                }}
              >
                <Pencil className="size-3.5" />
                编辑
              </Button>
              <Button
                className="gap-1.5"
                disabled={downloadMutation.isPending}
                onClick={() => downloadMutation.mutate(data.id)}
              >
                <Download className="size-3.5" />
                {downloadMutation.isPending ? '准备下载…' : '下载'}
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CoreDocDetailDialog;
