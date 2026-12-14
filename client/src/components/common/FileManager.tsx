import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Download,
  Eye,
  FileText,
  Loader2,
  Paperclip,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getDataloom } from '@lark-apaas/client-toolkit/dataloom';
import { getDefaultBucketId } from '@lark-apaas/client-toolkit/tools/storage';
import {
  FILE_CATEGORIES,
  FILE_CATEGORY_LABELS,
  FILE_STATUSES,
  FILE_STATUS_LABELS,
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  type FileCategory,
  type FileRecord,
  type FileStatus,
  type SlotStatus,
} from '@shared/api.interface';
import {
  batchUpdateFiles,
  createFile,
  deleteFile,
  fetchFiles,
  updateFile,
} from '@client/src/api/quality';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
import { Input } from '@client/src/components/ui/input';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { StatusPill, fileStatusTone } from '@client/src/components/common/StatusPill';
import EmptyState from '@client/src/components/common/EmptyState';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

interface UploadTask {
  key: string;
  file: File;
  status: 'queued' | 'uploading' | 'done' | 'error' | 'canceled';
  message?: string;
}

interface FileManagerProps {
  ownerType: string;
  ownerId?: string | null;
  projectId?: string | null;
  ownerLabel?: string;
  defaultCategory?: FileCategory;
  categories?: readonly FileCategory[];
  canEdit?: boolean;
  title?: string;
  emptyHint?: string;
}

const formatSize = (size: number): string => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
};

const formatDate = (value: string | null): string => (value ? value.slice(0, 10) : '—');

const BLOCKED_EXTENSIONS = [
  'exe',
  'bat',
  'cmd',
  'com',
  'msi',
  'scr',
  'vbs',
  'js',
  'jar',
  'sh',
  'dll',
  'ps1',
];

const isBlockedFile = (name: string): boolean => {
  const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() ?? '' : '';
  return BLOCKED_EXTENSIONS.includes(ext);
};

const computeChecksum = async (file: File): Promise<string | null> => {
  if (file.size > 100 * 1024 * 1024) return null;
  try {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
};

const FileManager = ({
  ownerType,
  ownerId,
  projectId,
  ownerLabel,
  defaultCategory = 'other',
  categories = FILE_CATEGORIES,
  canEdit = true,
  title = '资料与附件',
  emptyHint = '尚未上传资料。可一次选择多个文件批量导入。',
}: FileManagerProps) => {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<FileRecord | null>(null);
  const [editForm, setEditForm] = useState({
    category: defaultCategory as FileCategory,
    stage: '',
    fileStatus: 'provided' as FileStatus,
    actualDate: '',
    period: '',
    source: '',
    note: '',
  });
  const [batchCategory, setBatchCategory] = useState<FileCategory | ''>('');
  const [batchStatus, setBatchStatus] = useState<FileStatus | ''>('');
  const [deleteTarget, setDeleteTarget] = useState<FileRecord | null>(null);
  const [uploading, setUploading] = useState(false);

  const queryKey = ['files', ownerType, ownerId ?? '', projectId ?? ''];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => fetchFiles({ ownerType, ownerId: ownerId ?? undefined, projectId: projectId ?? undefined, pageSize: 100 }),
  });

  const files = useMemo(() => data?.items ?? [], [data]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['files'] });
    await queryClient.invalidateQueries({ queryKey: ['project'] });
    await queryClient.invalidateQueries({ queryKey: ['projects'] });
  };

  const updateMutation = useMutation({
    mutationFn: (payload: { id: string; body: Parameters<typeof updateFile>[1] }) =>
      updateFile(payload.id, payload.body),
    retry: false,
    onSuccess: async () => {
      toast.success('资料信息已更新');
      setEditing(null);
      await invalidate();
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '更新失败')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFile(id),
    retry: false,
    onSuccess: async () => {
      toast.success('资料已删除');
      setDeleteTarget(null);
      await invalidate();
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '删除失败')),
  });

  const batchMutation = useMutation({
    mutationFn: () =>
      batchUpdateFiles({
        fileIds: selectedIds,
        category: batchCategory || undefined,
        fileStatus: batchStatus || undefined,
      }),
    retry: false,
    onSuccess: async () => {
      toast.success(`已更新 ${selectedIds.length} 份资料`);
      setSelectedIds([]);
      setBatchCategory('');
      setBatchStatus('');
      await invalidate();
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '批量分类失败')),
  });

  const startUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const rawFiles = Array.from(fileList);
    const blockedFiles = rawFiles.filter((file) => isBlockedFile(file.name));
    if (blockedFiles.length > 0) {
      toast.error(
        `已拦截 ${blockedFiles.length} 个可执行文件：${blockedFiles.map((file) => file.name).join('、')}`,
      );
    }
    const incoming = rawFiles.filter((file) => !isBlockedFile(file.name));
    if (incoming.length === 0) return;
    cancelRef.current = false;
    setUploading(true);
    setTasks(
      incoming.map((file, index) => ({
        key: `${Date.now()}-${index}-${file.name}`,
        file,
        status: 'queued',
      })),
    );

    try {
      const dataloom = await getDataloom();
      const bucket = dataloom.storage.from(getDefaultBucketId());

      for (let index = 0; index < incoming.length; index += 1) {
        const current = incoming[index];
        const key = `${Date.now()}-${index}-${current.name}`;
        if (cancelRef.current) {
          setTasks((prev) =>
            prev.map((task) =>
              task.file === current && task.status === 'queued'
                ? { ...task, status: 'canceled' }
                : task,
            ),
          );
          continue;
        }
        setTasks((prev) =>
          prev.map((task) => (task.file === current ? { ...task, status: 'uploading' } : task)),
        );
        try {
          const { data: uploaded, error } = await bucket.uploadFile(current);
          if (error || !uploaded) {
            throw new Error('文件上传失败');
          }
          await createFile({
            ownerType,
            ownerId: ownerId ?? null,
            projectId: projectId ?? null,
            ownerLabel,
            category: defaultCategory,
            stage: null,
            name: current.name,
            size: current.size,
            mime: current.type,
            ext: current.name.includes('.') ? current.name.split('.').pop() ?? '' : '',
            url: uploaded.download_url,
            bucketId: uploaded.bucket_id,
            filePath: uploaded.file_path,
            fileStatus: 'provided',
            checksum: (await computeChecksum(current)) ?? undefined,
          });
          setTasks((prev) =>
            prev.map((task) => (task.file === current ? { ...task, status: 'done' } : task)),
          );
          await new Promise((resolve) => setTimeout(resolve, 200));
        } catch (error) {
          setTasks((prev) =>
            prev.map((task) =>
              task.file === current
                ? {
                    ...task,
                    status: 'error',
                    message: getApiErrorMessage(error, '上传失败，可重试'),
                  }
                : task,
            ),
          );
          void key;
        }
      }
      await invalidate();
    } catch (error) {
      toast.error(getApiErrorMessage(error, '上传初始化失败'));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const retryTask = async (task: UploadTask) => {
    setTasks((prev) =>
      prev.map((item) => (item.key === task.key ? { ...item, status: 'queued', message: undefined } : item)),
    );
    setUploading(true);
    try {
      const dataloom = await getDataloom();
      const bucket = dataloom.storage.from(getDefaultBucketId());
      setTasks((prev) =>
        prev.map((item) => (item.key === task.key ? { ...item, status: 'uploading' } : item)),
      );
      const { data: uploaded, error } = await bucket.uploadFile(task.file);
      if (error || !uploaded) throw new Error('文件上传失败');
      await createFile({
        ownerType,
        ownerId: ownerId ?? null,
        projectId: projectId ?? null,
        ownerLabel,
        category: defaultCategory,
        stage: null,
        name: task.file.name,
        size: task.file.size,
        mime: task.file.type,
        ext: task.file.name.includes('.') ? task.file.name.split('.').pop() ?? '' : '',
        url: uploaded.download_url,
        bucketId: uploaded.bucket_id,
        filePath: uploaded.file_path,
        fileStatus: 'provided',
        checksum: (await computeChecksum(task.file)) ?? undefined,
      });
      setTasks((prev) =>
        prev.map((item) => (item.key === task.key ? { ...item, status: 'done' } : item)),
      );
      await invalidate();
    } catch (error) {
      setTasks((prev) =>
        prev.map((item) =>
          item.key === task.key
            ? { ...item, status: 'error', message: getApiErrorMessage(error, '上传失败') }
            : item,
        ),
      );
    } finally {
      setUploading(false);
    }
  };

  const openEdit = (file: FileRecord) => {
    setEditing(file);
    setEditForm({
      category: file.category,
      stage: file.stage ?? '',
      fileStatus: file.fileStatus,
      actualDate: file.actualDate ?? '',
      period: file.period ?? '',
      source: file.source ?? '',
      note: file.note ?? '',
    });
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allSelected = files.length > 0 && selectedIds.length === files.length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-medium text-foreground">{title}</h3>
          <span className="tnum text-[11px] text-muted-foreground">{files.length} 份</span>
        </div>
        {canEdit ? (
          <div className="flex items-center gap-2">
            {uploading ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                <X className="size-3.5" />
                取消未完成
              </Button>
            ) : null}
            <Button size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              <Upload className="size-3.5" />
              批量上传
            </Button>
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => void startUpload(event.target.files)}
            />
          </div>
        ) : null}
      </div>

      {tasks.length > 0 ? (
        <div className="space-y-1.5 rounded-md border border-border bg-muted/40 p-2.5">
          {tasks.map((task) => (
            <div key={task.key} className="flex items-center gap-2 text-[12px]">
              <span className="min-w-0 flex-1 truncate text-foreground">{task.file.name}</span>
              <span className="tnum shrink-0 text-muted-foreground">{formatSize(task.file.size)}</span>
              {task.status === 'queued' ? (
                <span className="shrink-0 text-muted-foreground">排队中</span>
              ) : null}
              {task.status === 'uploading' ? (
                <span className="flex shrink-0 items-center gap-1 text-status-inprogress">
                  <Loader2 className="size-3 animate-spin" />
                  上传中
                </span>
              ) : null}
              {task.status === 'done' ? (
                <span className="flex shrink-0 items-center gap-1 text-status-done">
                  <Check className="size-3" />
                  已上传
                </span>
              ) : null}
              {task.status === 'canceled' ? (
                <span className="shrink-0 text-muted-foreground">已取消</span>
              ) : null}
              {task.status === 'error' ? (
                <span className="flex shrink-0 items-center gap-1 text-status-overdue">
                  <AlertCircle className="size-3" />
                  {task.message ?? '失败'}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 px-1.5 text-[11px]"
                    onClick={() => void retryTask(task)}
                  >
                    重试
                  </Button>
                </span>
              ) : null}
            </div>
          ))}
          {!uploading ? (
            <div className="flex justify-end">
              <Button size="sm" variant="ghost" onClick={() => setTasks([])}>
                清空上传记录
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {selectedIds.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/25 bg-accent px-3 py-2">
          <span className="text-[12px] text-foreground">已选 {selectedIds.length} 份</span>
          <Select
            value={batchCategory || undefined}
            onValueChange={(value) => setBatchCategory(value as FileCategory)}
          >
            <SelectTrigger className="h-7 w-[140px] text-[12px]">
              <SelectValue placeholder="批量设为类别" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {FILE_CATEGORY_LABELS[category]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={batchStatus || undefined}
            onValueChange={(value) => setBatchStatus(value as FileStatus)}
          >
            <SelectTrigger className="h-7 w-[132px] text-[12px]">
              <SelectValue placeholder="批量设为状态" />
            </SelectTrigger>
            <SelectContent>
              {FILE_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {FILE_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-7 text-[12px]"
            disabled={!batchCategory && !batchStatus}
            onClick={() => batchMutation.mutate()}
          >
            应用
          </Button>
          <Button size="sm" variant="ghost" className="h-7 text-[12px]" onClick={() => setSelectedIds([])}>
            取消选择
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-11 animate-pulse rounded-md border border-border bg-muted/60" />
          ))}
        </div>
      ) : files.length === 0 ? (
        <EmptyState compact icon={Paperclip} title="暂无资料" description={emptyHint} />
      ) : (
        <div className="overflow-hidden rounded-md border border-border">
          <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-3 py-1.5 text-[11px] text-muted-foreground">
            <Checkbox
              checked={allSelected}
              aria-label="全选资料"
              onCheckedChange={(checked) => setSelectedIds(checked ? files.map((file) => file.id) : [])}
            />
            <span className="flex-1">文件</span>
            <span className="hidden w-[112px] sm:block">类别</span>
            <span className="hidden w-[92px] sm:block">状态</span>
            <span className="hidden w-[84px] md:block">上传日期</span>
            <span className="w-[104px] text-right">操作</span>
          </div>
          <ul className="divide-y divide-border">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-2 px-3 py-2 transition-colors hover:bg-muted/50">
                <Checkbox
                  checked={selectedIds.includes(file.id)}
                  aria-label={`选择 ${file.name}`}
                  onCheckedChange={() => toggleSelected(file.id)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate text-[12.5px] text-foreground">{file.name}</span>
                    {file.isHistory ? (
                      <span className="shrink-0 rounded-sm border border-highlight/30 bg-highlight/10 px-1 text-[10px] text-highlight">
                        历史
                      </span>
                    ) : null}
                    <span className="tnum shrink-0 text-[10px] text-muted-foreground">v{file.version}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="tnum">{formatSize(file.size)}</span>
                    <span>{file.uploaderName ?? '—'}</span>
                    {file.actualDate ? <span>实际 {file.actualDate}</span> : null}
                    {file.note ? <span className="truncate">说明：{file.note}</span> : null}
                  </div>
                </div>
                <div className="hidden w-[112px] sm:block">
                  <span className="text-[11px] text-muted-foreground">
                    {FILE_CATEGORY_LABELS[file.category]}
                  </span>
                </div>
                <div className="hidden w-[92px] sm:block">
                  <StatusPill tone={fileStatusTone(file.fileStatus)}>
                    {FILE_STATUS_LABELS[file.fileStatus]}
                  </StatusPill>
                </div>
                <div className="hidden w-[84px] text-[11px] text-muted-foreground md:block">
                  <span className="tnum">{formatDate(file.uploadedAt)}</span>
                </div>
                <div className="flex w-[104px] shrink-0 items-center justify-end gap-0.5">
                  {file.url ? (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        aria-label={`预览 ${file.name}`}
                        onClick={() => window.open(file.url ?? '', '_blank', 'noopener')}
                      >
                        <Eye className="size-3.5" />
                      </Button>
                      <UniversalLink
                        to={file.url}
                        download={file.name}
                        aria-label={`下载 ${file.name}`}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <Download className="size-3.5" />
                      </UniversalLink>
                    </>
                  ) : null}
                  {canEdit ? (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        aria-label={`编辑 ${file.name}`}
                        onClick={() => openEdit(file)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        aria-label={`删除 ${file.name}`}
                        onClick={() => setDeleteTarget(file)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (!open ? setEditing(null) : null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[15px]">资料信息</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="rounded-md bg-muted px-3 py-2 text-[12px] text-muted-foreground">
              {editing?.name}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">资料分类</span>
                <Select
                  value={editForm.category}
                  onValueChange={(value) =>
                    setEditForm((prev) => ({ ...prev, category: value as FileCategory }))
                  }
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FILE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {FILE_CATEGORY_LABELS[category]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">归属阶段</span>
                <Select
                  value={editForm.stage || 'none'}
                  onValueChange={(value) =>
                    setEditForm((prev) => ({ ...prev, stage: value === 'none' ? '' : value }))
                  }
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">不指定</SelectItem>
                    {PROJECT_STAGES.map((stage) => (
                      <SelectItem key={stage} value={stage}>
                        {PROJECT_STAGE_LABELS[stage]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">资料状态</span>
                <Select
                  value={editForm.fileStatus}
                  onValueChange={(value) =>
                    setEditForm((prev) => ({ ...prev, fileStatus: value as FileStatus }))
                  }
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FILE_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {FILE_STATUS_LABELS[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">可确认的实际日期</span>
                <Input
                  className="h-8"
                  value={editForm.actualDate}
                  placeholder="如 2025-06，或填不详"
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, actualDate: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">所属时期</span>
                <Input
                  className="h-8"
                  value={editForm.period}
                  placeholder="如 2025 年上半年"
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, period: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">原始文件来源</span>
                <Input
                  className="h-8"
                  value={editForm.source}
                  placeholder="如 实验室电脑、客户邮件"
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, source: event.target.value }))
                  }
                />
              </label>
            </div>
            <label className="block space-y-1 text-[12px]">
              <span className="text-muted-foreground">补充说明 / 缺失原因</span>
              <Textarea
                rows={2}
                value={editForm.note}
                placeholder="说明资料内容，或标注未留存、未形成的原因"
                onChange={(event) => setEditForm((prev) => ({ ...prev, note: event.target.value }))}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
              取消
            </Button>
            <Button
              size="sm"
              disabled={updateMutation.isPending}
              onClick={() => {
                if (!editing) return;
                updateMutation.mutate({
                  id: editing.id,
                  body: {
                    category: editForm.category,
                    stage: editForm.stage || null,
                    fileStatus: editForm.fileStatus,
                    actualDate: editForm.actualDate || null,
                    period: editForm.period || null,
                    source: editForm.source || null,
                    note: editForm.note || null,
                  },
                });
              }}
            >
              {updateMutation.isPending ? '保存中…' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-[15px]">删除资料</DialogTitle>
          </DialogHeader>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            将删除「{deleteTarget?.name}」的记录，删除动作会写入审计日志。确认继续？
          </p>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
            >
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FileManager;
