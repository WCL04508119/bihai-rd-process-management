import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, PackageCheck, Plus, RefreshCw, X } from 'lucide-react';
import type { TransferRecord } from '@shared/api.interface';
import { fetchTransfers } from '@client/src/api/assets';
import EmptyState from '@client/src/components/common/EmptyState';
import ProjectSelect from '@client/src/components/common/ProjectSelect';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';
import SkeletonRows from './SkeletonRows';
import TransferDetailDialog from './TransferDetailDialog';
import TransferFormDialog from './TransferFormDialog';

const HEAD_CLASS = 'h-9 px-3 text-[11px] font-medium text-muted-foreground';
const CELL_CLASS = 'px-3 py-2 text-[12px]';

interface TransferTabProps {
  projectId: string | null;
  onProjectChange: (value: string | null) => void;
}

const TransferTab = ({ projectId, onProjectChange }: TransferTabProps) => {
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TransferRecord | null>(null);
  const [viewing, setViewing] = useState<TransferRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(keywordInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const listQuery = useQuery({
    queryKey: ['archives', 'transfers', projectId ?? '', keyword],
    queryFn: () =>
      fetchTransfers({
        projectId: projectId ?? undefined,
        keyword: keyword || undefined,
        pageSize: 50,
      }),
  });

  const rows = listQuery.data?.items ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (transfer: TransferRecord) => {
    setViewing(null);
    setEditing(transfer);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2 rounded-md border border-border bg-card p-3">
        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">项目</Label>
          <div className="flex items-center gap-1">
            <ProjectSelect
              value={projectId}
              onChange={(value) => onProjectChange(value)}
              placeholder="全部项目"
              className="w-[240px]"
            />
            {projectId ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="清除项目筛选"
                className="size-8 shrink-0"
                onClick={() => onProjectChange(null)}
              >
                <X className="size-3.5" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="transfer-keyword" className="text-[11px] text-muted-foreground">
            关键词
          </Label>
          <Input
            id="transfer-keyword"
            value={keywordInput}
            placeholder="移交标题或适用范围"
            className="w-[220px]"
            onChange={(event) => setKeywordInput(event.target.value)}
          />
        </div>

        <div className="ml-auto flex items-center gap-2 pb-0.5">
          <Button type="button" variant="outline" size="sm" onClick={openCreate}>
            <Plus className="size-3.5" />
            新增移交
          </Button>
        </div>
      </div>

      <SectionCard
        title="生产移交记录"
        description={`共 ${rows.length} 条记录`}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void listQuery.refetch()}
            aria-label="刷新生产移交记录"
          >
            <RefreshCw className="size-3.5" />
            刷新
          </Button>
        }
        bodyClassName="p-0"
      >
        {listQuery.isError ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <div className="text-[13px] text-foreground">生产移交记录加载失败</div>
            <p className="max-w-md text-[12px] text-muted-foreground">
              服务暂时无法返回移交记录，请重试；若持续失败请联系系统管理员核对数据库连接。
            </p>
            <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()}>
              <RefreshCw className="size-3.5" />
              重新加载
            </Button>
          </div>
        ) : !listQuery.isLoading && rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={PackageCheck}
              title="暂无生产移交记录"
              description="研发成果转入量产前，登记最终技术方案版本、生产工艺与检验要求，并上传移交文件。"
              action={
                <Button type="button" size="sm" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  新增移交
                </Button>
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={HEAD_CLASS}>项目</TableHead>
                <TableHead className={HEAD_CLASS}>移交标题</TableHead>
                <TableHead className={HEAD_CLASS}>方案版本</TableHead>
                <TableHead className={HEAD_CLASS}>适用范围</TableHead>
                <TableHead className={HEAD_CLASS}>实际移交情况</TableHead>
                <TableHead className={HEAD_CLASS}>移交日期</TableHead>
                <TableHead className={HEAD_CLASS}>经办人</TableHead>
                <TableHead className={`${HEAD_CLASS} text-right`}>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listQuery.isLoading ? (
                <SkeletonRows columns={8} />
              ) : (
                rows.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className={`${CELL_CLASS} max-w-[180px]`}>
                      <span className="block truncate" title={transfer.projectName ?? undefined}>
                        {transfer.projectName ?? '—'}
                      </span>
                    </TableCell>
                    <TableCell className={`${CELL_CLASS} max-w-[220px]`}>
                      <span className="block truncate text-foreground" title={transfer.title}>
                        {transfer.title}
                      </span>
                    </TableCell>
                    <TableCell className={`${CELL_CLASS} tnum`}>
                      {transfer.solutionVersion ?? '—'}
                    </TableCell>
                    <TableCell className={`${CELL_CLASS} max-w-[180px]`}>
                      <span className="line-clamp-2 text-muted-foreground">
                        {transfer.scope ?? '—'}
                      </span>
                    </TableCell>
                    <TableCell className={`${CELL_CLASS} max-w-[180px]`}>
                      <span className="line-clamp-2 text-muted-foreground">
                        {transfer.actualStatus ?? '—'}
                      </span>
                    </TableCell>
                    <TableCell className={`${CELL_CLASS} tnum`}>
                      {transfer.transferredAt ?? '未记录'}
                    </TableCell>
                    <TableCell className={CELL_CLASS}>
                      {transfer.operatorName ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className={`${CELL_CLASS} text-right`}>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => setViewing(transfer)}
                        >
                          查看
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => openEdit(transfer)}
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
        )}
      </SectionCard>

      <TransferFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        transfer={editing}
        presetProjectId={projectId}
        onSaved={(saved) => setViewing(saved)}
      />

      <TransferDetailDialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        transfer={viewing}
        onEdit={openEdit}
      />
    </div>
  );
};

export default TransferTab;
