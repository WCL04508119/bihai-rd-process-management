import { Download, Pencil } from 'lucide-react';
import {
  ARCHIVE_STATUS_LABELS,
  type ArchiveRecord,
} from '@shared/api.interface';
import FieldList, { type FieldItem } from '@client/src/components/common/FieldList';
import FileManager from '@client/src/components/common/FileManager';
import { StatusPill } from '@client/src/components/common/StatusPill';
import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { archiveStatusTone, downloadCsv } from './archiveUtils';

interface ArchiveDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  archive: ArchiveRecord | null;
  onEdit?: (archive: ArchiveRecord) => void;
}

const ArchiveDetailDialog = ({
  open,
  onOpenChange,
  archive,
  onEdit,
}: ArchiveDetailDialogProps) => {
  if (!archive) {
    return null;
  }

  const fields: FieldItem[] = [
    { label: '归档编号', value: archive.archiveNo, mono: true },
    {
      label: '所属项目',
      value: archive.projectCode
        ? `${archive.projectCode} · ${archive.projectName ?? ''}`
        : archive.projectName ?? '—',
    },
    { label: '结题日期', value: archive.closedAt, mono: true },
    { label: '成果版本', value: archive.resultVersion, mono: true },
    {
      label: '技术成熟情况',
      value: archive.maturity ? (
        <StatusPill tone="neutral">{archive.maturity}</StatusPill>
      ) : null,
    },
    {
      label: '归档状态',
      value: (
        <StatusPill tone={archiveStatusTone(archive.status)}>
          {ARCHIVE_STATUS_LABELS[archive.status]}
        </StatusPill>
      ),
    },
    { label: '归档类别', value: archive.archiveCategory },
    { label: '商业化状态', value: archive.commercialStatus },
    { label: '知识产权信息', value: archive.ipInfo, span: 2 },
    { label: '结题结论', value: archive.conclusion, span: 2 },
    { label: '未解决事项', value: archive.unresolved, span: 2 },
    { label: '报告说明', value: archive.reportNote, span: 2 },
    { label: '经办人', value: archive.operatorName },
    { label: '附件数', value: `${archive.fileCount} 份`, mono: true },
    { label: '创建时间', value: archive.createdAt.slice(0, 16).replace('T', ' '), mono: true },
  ];

  const handleExport = () => {
    const rows: string[][] = [
      ['字段', '内容'],
      ['归档编号', archive.archiveNo],
      ['所属项目', `${archive.projectCode ?? ''} ${archive.projectName ?? ''}`.trim()],
      ['结题报告标题', archive.title],
      ['结题日期', archive.closedAt ?? ''],
      ['技术成熟情况', archive.maturity ?? ''],
      ['成果版本', archive.resultVersion ?? ''],
      ['归档类别', archive.archiveCategory ?? ''],
      ['知识产权信息', archive.ipInfo ?? ''],
      ['商业化状态', archive.commercialStatus ?? ''],
      ['归档状态', ARCHIVE_STATUS_LABELS[archive.status]],
      ['结题结论', archive.conclusion ?? ''],
      ['未解决事项', archive.unresolved ?? ''],
      ['报告说明', archive.reportNote ?? ''],
      ['经办人', archive.operatorName ?? ''],
      ['创建时间', archive.createdAt],
    ];
    downloadCsv(`${archive.archiveNo}-成果档案.csv`, rows);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-[16px]">{archive.title}</DialogTitle>
          <DialogDescription className="tnum text-[12px]">
            {archive.archiveNo} · 结题归档于 {archive.closedAt ?? '未记录日期'}
          </DialogDescription>
        </DialogHeader>

        <FieldList items={fields} columns={2} />

        <div className="border-t border-border pt-3">
          <FileManager
            ownerType="archive"
            ownerId={archive.id}
            projectId={archive.projectId}
            ownerLabel={archive.title}
            defaultCategory="archive"
            title="归档证据"
            emptyHint="尚未上传报告原件、检测报告或应用案例。可一次选择多个文件批量上传。"
          />
        </div>

        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="outline" onClick={handleExport}>
            <Download className="size-3.5" />
            导出档案
          </Button>
          <div className="flex items-center gap-2">
            {onEdit ? (
              <Button type="button" variant="outline" onClick={() => onEdit(archive)}>
                <Pencil className="size-3.5" />
                编辑归档
              </Button>
            ) : null}
            <Button type="button" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ArchiveDetailDialog;
