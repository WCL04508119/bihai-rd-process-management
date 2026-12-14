import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardList } from 'lucide-react';
import {
  FILE_CATEGORY_LABELS,
  PROJECT_STAGE_LABELS,
  SLOT_STATUS_LABELS,
  type ArchiveSummary,
} from '@shared/api.interface';
import SectionCard from '@client/src/components/common/SectionCard';
import { StatusPill, stageTone } from '@client/src/components/common/StatusPill';
import { Progress } from '@client/src/components/ui/progress';
import { Button } from '@client/src/components/ui/button';
import { slotTone, resolveSummaryLink } from './archiveUtils';

interface SummaryPanelProps {
  summary: ArchiveSummary;
  onStartArchive: () => void;
  disabled?: boolean;
}

const SummaryPanel = ({ summary, onStartArchive, disabled = false }: SummaryPanelProps) => {
  const project = summary.project;

  return (
    <SectionCard
      title="结题报告汇总"
      description="核对项目各阶段资料与缺失项，资料齐备后发起结题归档"
      actions={
        <Button
          type="button"
          size="sm"
          data-ai-section-type="button"
          disabled={disabled}
          onClick={onStartArchive}
        >
          <ClipboardList className="size-3.5" />
          发起结题归档
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-border bg-muted/40 p-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="doc-code">{project.code}</span>
              <span className="text-[14px] font-medium text-foreground">{project.name}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
              <StatusPill tone={stageTone(project.stage)}>
                {PROJECT_STAGE_LABELS[project.stage]}
              </StatusPill>
              <span>{project.department}</span>
              <span className="tnum">负责人 {project.ownerName ?? '未指定'}</span>
              <span className="tnum">进度 {project.progress}%</span>
            </div>
          </div>
          <div className="w-full space-y-1.5 sm:w-[220px]">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] text-muted-foreground">资料完整度</span>
              <span className="tnum text-[24px] leading-none text-primary">
                {summary.completeness}%
              </span>
            </div>
            <Progress value={summary.completeness} aria-label="资料完整度" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {summary.sections.map((section) => (
            <div key={section.label} className="rounded-md border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-foreground">{section.label}</span>
                <span className="tnum text-[11px] text-muted-foreground">
                  {section.count} 条
                </span>
              </div>
              {section.items.length === 0 ? (
                <p className="mt-2 text-[12px] text-muted-foreground">暂无记录</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {section.items.map((item, index) => {
                    const href = resolveSummaryLink(item.linkType, item.linkId, project.id);
                    return (
                      <li
                        key={`${section.label}-${item.label}-${index}`}
                        className="flex items-baseline justify-between gap-3 text-[12px]"
                      >
                        <span className="shrink-0 text-muted-foreground">{item.label}</span>
                        {href ? (
                          <Link
                            to={href}
                            className="truncate text-primary hover:underline"
                            title={item.value}
                          >
                            {item.value}
                          </Link>
                        ) : (
                          <span className="truncate text-foreground" title={item.value}>
                            {item.value}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <AlertTriangle className="size-3.5 text-status-warning" />
            资料缺失项
            <span className="tnum text-[11px] text-muted-foreground">
              {summary.missingDocs.length} 项
            </span>
          </div>
          {summary.missingDocs.length === 0 ? (
            <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-3 text-[12px] text-muted-foreground">
              资料清单未发现待补充项，可直接发起结题归档。
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {summary.missingDocs.map((doc, index) => (
                <li
                  key={`${doc.category}-${doc.name}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2 text-[12px]">
                    <span className="doc-code">{FILE_CATEGORY_LABELS[doc.category]}</span>
                    <span className="truncate text-foreground">{doc.name}</span>
                  </div>
                  <StatusPill tone={slotTone(doc.status)}>
                    {SLOT_STATUS_LABELS[doc.status]}
                  </StatusPill>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </SectionCard>
  );
};

export default SummaryPanel;
