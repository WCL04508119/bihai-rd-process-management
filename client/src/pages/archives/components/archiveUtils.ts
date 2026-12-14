import type { ArchiveStatus, SlotStatus } from '@shared/api.interface';
import type { Tone } from '@client/src/components/common/StatusPill';

/** 技术成熟情况选项（RES-02） */
export const MATURITY_OPTIONS = ['实验室阶段', '小试成熟', '中试成熟', '可产业化', '其他'] as const;

export const archiveStatusTone = (status: ArchiveStatus): Tone =>
  status === 'archived' ? 'success' : 'warning';

export const slotTone = (status: SlotStatus): Tone => {
  if (status === 'uploaded') return 'success';
  if (status === 'pending') return 'warning';
  return 'neutral';
};

/** 结题汇总条目链接（linkType / linkId） */
export const resolveSummaryLink = (
  linkType: string | null,
  linkId: string | null,
  projectId: string,
): string | null => {
  if (!linkId) return null;
  if (linkType === 'project') return `/projects/${linkId}`;
  if (linkType === 'experiment') return `/experiments/${linkId}`;
  if (
    linkType === 'validation' ||
    linkType === 'pilot' ||
    linkType === 'inspection' ||
    linkType === 'application'
  ) {
    return `/testing?tab=${linkType}`;
  }
  return `/projects/${projectId}`;
};

const escapeCell = (cell: string): string => `"${cell.split('"').join('""')}"`;

/** 导出 CSV（UTF-8 BOM，Excel 直接可读） */
export const downloadCsv = (filename: string, rows: string[][]): void => {
  const content = rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
