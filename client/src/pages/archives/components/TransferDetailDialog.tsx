import { Pencil } from 'lucide-react';
import type { TransferRecord } from '@shared/api.interface';
import FieldList, { type FieldItem } from '@client/src/components/common/FieldList';
import FileManager from '@client/src/components/common/FileManager';
import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';

interface TransferDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transfer: TransferRecord | null;
  onEdit?: (transfer: TransferRecord) => void;
}

const TransferDetailDialog = ({
  open,
  onOpenChange,
  transfer,
  onEdit,
}: TransferDetailDialogProps) => {
  if (!transfer) {
    return null;
  }

  const fields: FieldItem[] = [
    { label: '移交项目', value: transfer.projectName },
    { label: '移交标题', value: transfer.title },
    { label: '最终技术方案版本', value: transfer.solutionVersion, mono: true },
    { label: '移交日期', value: transfer.transferredAt, mono: true },
    { label: '经办人', value: transfer.operatorName },
    {
      label: '登记时间',
      value: transfer.createdAt.slice(0, 16).replace('T', ' '),
      mono: true,
    },
    { label: '适用范围', value: transfer.scope, span: 2 },
    { label: '生产工艺', value: transfer.process, span: 2 },
    { label: '原料及检验要求', value: transfer.materialRequirement, span: 2 },
    { label: '成品检验要求', value: transfer.inspectionRequirement, span: 2 },
    { label: '实际移交情况', value: transfer.actualStatus, span: 2 },
    { label: '移交文件说明', value: transfer.fileNote, span: 2 },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-[16px]">{transfer.title}</DialogTitle>
          <DialogDescription className="text-[12px]">
            {transfer.projectName ?? '未关联项目'} · 移交文件与工艺资料在此维护
          </DialogDescription>
        </DialogHeader>

        <FieldList items={fields} columns={2} />

        <div className="border-t border-border pt-3">
          <FileManager
            ownerType="transfer"
            ownerId={transfer.id}
            projectId={transfer.projectId}
            ownerLabel={transfer.title}
            defaultCategory="process"
            title="移交文件"
            emptyHint="尚未上传移交文件。可上传工艺规程、检验规范、图纸等文件，支持批量导入。"
          />
        </div>

        <DialogFooter>
          {onEdit ? (
            <Button type="button" variant="outline" onClick={() => onEdit(transfer)}>
              <Pencil className="size-3.5" />
              编辑移交
            </Button>
          ) : null}
          <Button type="button" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TransferDetailDialog;
