import dayjs from 'dayjs';
import type { ProjectRecord } from '@shared/api.interface';
import {
  PROJECT_DOMAIN_LABELS,
  PROJECT_FLOW_TYPE_LABELS,
  PROJECT_STAGE_LABELS,
  PROJECT_STATUS_LABELS,
} from '@shared/api.interface';

export const formatDate = (value: string | null): string =>
  value ? dayjs(value).format('YYYY-MM-DD') : '—';

export const formatRelativeDate = (value: string | null): string => {
  if (!value) return '—';
  const target = dayjs(value);
  if (!target.isValid()) return '—';
  const days: number = dayjs().startOf('day').diff(target.startOf('day'), 'day');
  if (days <= 0) return '今天';
  if (days === 1) return '昨天';
  if (days < 7) return `${days} 天前`;
  if (days < 30) return `${Math.floor(days / 7)} 周前`;
  if (target.year() === dayjs().year()) return target.format('MM-DD');
  return target.format('YYYY-MM-DD');
};

export const completenessBarClass = (value: number): string => {
  if (value >= 90) return 'bg-status-done';
  if (value >= 70) return 'bg-status-inprogress';
  if (value >= 50) return 'bg-status-warning';
  return 'bg-status-overdue';
};

const CSV_HEADERS: string[] = [
  '项目编号',
  '项目名称',
  '产品',
  '来源类型',
  '领域',
  '部门',
  '负责人',
  '当前阶段',
  '状态',
  '资料完整度',
  '未解决问题数',
  '计划开始',
  '计划结束',
  '最近更新',
];

const escapeCell = (cell: string): string => `"${cell.replace(/"/g, '""')}"`;

export const exportProjectsCsv = (items: ProjectRecord[]): void => {
  const rows: string[][] = items.map((project: ProjectRecord) => [
    project.code,
    project.name,
    project.product ?? '',
    PROJECT_FLOW_TYPE_LABELS[project.flowType],
    PROJECT_DOMAIN_LABELS[project.domain],
    project.department,
    project.ownerName ?? '',
    PROJECT_STAGE_LABELS[project.stage],
    PROJECT_STATUS_LABELS[project.status],
    `${project.completeness}%`,
    String(project.openIssues),
    formatDate(project.planStart),
    formatDate(project.planEnd),
    formatDate(project.lastActivityAt ?? project.updatedAt),
  ]);

  const csv: string = [CSV_HEADERS, ...rows]
    .map((columns: string[]) => columns.map(escapeCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `项目清单_${dayjs().format('YYYYMMDD')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};
