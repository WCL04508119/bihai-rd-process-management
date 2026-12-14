import {
  FILE_CATEGORY_LABELS,
  ISSUE_STATUS_LABELS,
  PROJECT_DOMAIN_LABELS,
  PROJECT_FLOW_TYPE_LABELS,
  PROJECT_STAGE_LABELS,
  PROJECT_STATUS_LABELS,
  SLOT_STATUS_LABELS,
  type ProjectDetail,
} from '@shared/api.interface';

export const formatDay = (
  value: string | null | undefined,
): string => (value ? value.slice(0, 10) : '—');

export const formatDateTime = (
  value: string | null | undefined,
): string => (value ? value.slice(0, 16).replace('T', ' ') : '—');

export const daysSince = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return null;
  return Math.max(0, Math.floor((Date.now() - then) / 86_400_000));
};

const TIMELINE_KIND_LABELS: Record<string, string> = {
  baseline: '基线补录',
  progress: '进展',
  issue: '问题',
  revision: '修订',
  experiment: '实验',
  sample: '样品',
  validation: '验证',
  pilot: '中试',
  inspection: '检测',
  application: '应用',
  file: '资料',
  archive: '归档',
  solution: '技术方案',
  milestone: '里程碑',
};

export const timelineKindLabel = (kind: string): string =>
  TIMELINE_KIND_LABELS[kind] ?? kind;

export const timelineLink = (
  linkType: string | null,
  linkId: string | null,
  projectId: string,
): string | null => {
  if (!linkType) return null;
  if (linkType === 'experiment' && linkId) return `/experiments/${linkId}`;
  if (linkType === 'sample') return `/samples?projectId=${projectId}`;
  if (
    linkType === 'validation' ||
    linkType === 'pilot' ||
    linkType === 'inspection' ||
    linkType === 'application'
  ) {
    return `/testing?projectId=${projectId}&tab=${linkType}`;
  }
  return null;
};

export const REVISION_CHANGE_TYPES = [
  'target',
  'member',
  'deadline',
  'route',
  'other',
] as const;

export const REVISION_CHANGE_TYPE_LABELS: Record<string, string> = {
  target: '目标变更',
  member: '成员变更',
  deadline: '期限变更',
  route: '技术路线变更',
  other: '其他变更',
};

const csvCell = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return '';
  return `"${String(value).replace(/"/g, '""')}"`;
};

export const downloadCsv = (
  filename: string,
  rows: (string | number | null | undefined)[][],
): void => {
  const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const buildProjectArchiveRows = (
  project: ProjectDetail,
): (string | number | null)[][] => {
  const rows: (string | number | null)[][] = [];
  const push = (label: string, value: string | number | null): void => {
    rows.push([label, value]);
  };

  rows.push(['项目档案', `${project.code} ${project.name}`]);
  rows.push(['导出时间', formatDateTime(new Date().toISOString())]);
  rows.push([]);

  rows.push(['基本信息', '']);
  push('项目编号', project.code);
  push('项目名称', project.name);
  push('来源类型', PROJECT_FLOW_TYPE_LABELS[project.flowType]);
  push('领域', PROJECT_DOMAIN_LABELS[project.domain]);
  push('部门', project.department);
  push('产品', project.product);
  push('负责人', project.ownerName);
  push('成员', project.memberNames.join('、'));
  push('阶段', PROJECT_STAGE_LABELS[project.stage]);
  push('状态', PROJECT_STATUS_LABELS[project.status]);
  push('进度', `${project.progress}%`);
  push('资料完整度', `${project.completeness}%`);
  push('计划起止', `${formatDay(project.planStart)} ~ ${formatDay(project.planEnd)}`);
  push('实际开始', formatDay(project.actualStart));
  push('导入日期', formatDay(project.importDate));
  push('标签', project.tags.join('、'));
  push('研发背景', project.background);
  push('研发目标', project.objective);
  push('目标及指标', project.targetMetrics);
  push('预期成果', project.expectedOutput);
  push('技术路线', project.technicalRoute);
  rows.push([]);

  if (project.flowType === 'ongoing') {
    rows.push(['历史在研基线（HIS-03 / HIS-08）', '']);
    push('已完成工作', project.baselineCompleted);
    push('最新技术方案', project.baselineSolution);
    push('代表性结论与性能数据', project.baselineResults);
    push('已有报告', project.baselineReports);
    push('未解决问题', project.baselineIssues);
    push('后续计划', project.baselineNextPlan);
    push('基线说明', project.baselineNote);
    push('补录人', project.baselineEnteredBy);
    push('系统补录时间', formatDateTime(project.baselineEnteredAt));
    rows.push([]);
  }

  rows.push(['资料清单（PRJ-04）', '']);
  rows.push(['类别', '槽位', '状态', '备注']);
  project.docSlots.forEach((slot) => {
    rows.push([
      FILE_CATEGORY_LABELS[slot.category],
      slot.name,
      SLOT_STATUS_LABELS[slot.status],
      slot.note,
    ]);
  });
  rows.push([]);

  rows.push(['进度记录', '']);
  rows.push(['发生日期', '阶段', '进度', '本阶段进展', '相关成果', '待解决问题', '经办人']);
  project.progressLogs.forEach((log) => {
    rows.push([
      formatDay(log.occurredAt),
      PROJECT_STAGE_LABELS[log.stage],
      `${log.progress}%`,
      log.content,
      log.achievements,
      log.openIssues,
      log.operatorName,
    ]);
  });
  rows.push([]);

  rows.push(['问题与改进（PRJ-06）', '']);
  rows.push(['标题', '原因', '改进措施', '实际结果', '状态', '经办人']);
  project.issues.forEach((issue) => {
    rows.push([
      issue.title,
      issue.cause,
      issue.action,
      issue.result,
      ISSUE_STATUS_LABELS[issue.status],
      issue.operatorName,
    ]);
  });
  rows.push([]);

  rows.push(['实验记录', '']);
  rows.push(['编号', '标题', '阶段', '实验人', '发生日期', '状态', '结论']);
  project.experiments.forEach((experiment) => {
    rows.push([
      experiment.code,
      experiment.title,
      PROJECT_STAGE_LABELS[experiment.stage],
      experiment.experimenterName,
      formatDay(experiment.occurredAt),
      experiment.status,
      experiment.conclusion,
    ]);
  });
  rows.push([]);

  rows.push(['修订历史（PRJ-05）', '']);
  rows.push(['版本', '变更类型', '摘要', '原因', '变更前', '变更后', '经办人', '时间']);
  project.revisions.forEach((revision) => {
    rows.push([
      `v${revision.version}`,
      revision.changeType,
      revision.summary,
      revision.reason,
      revision.oldValue,
      revision.newValue,
      revision.operatorName,
      formatDateTime(revision.createdAt),
    ]);
  });
  rows.push([]);

  rows.push(['研发时间线', '']);
  rows.push(['发生时间', '类型', '标题', '说明', '经办人', '历史基线']);
  project.timeline.forEach((item) => {
    rows.push([
      formatDateTime(item.occurredAt),
      timelineKindLabel(item.kind),
      item.title,
      item.detail,
      item.actorName,
      item.isHistory ? '是' : '否',
    ]);
  });
  rows.push([]);

  rows.push(['结题归档', '']);
  if (project.archive) {
    push('归档编号', project.archive.archiveNo);
    push('标题', project.archive.title);
    push('结论', project.archive.conclusion);
    push('成熟度', project.archive.maturity);
    push('状态', project.archive.status);
    push('归档时间', formatDay(project.archive.closedAt));
  } else {
    push('归档状态', '尚未结题归档');
  }

  return rows;
};

export const downloadProjectArchive = (project: ProjectDetail): void => {
  downloadCsv(`项目档案-${project.code}.csv`, buildProjectArchiveRows(project));
};
