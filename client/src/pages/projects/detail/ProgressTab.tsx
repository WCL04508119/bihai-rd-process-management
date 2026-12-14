import { useState } from 'react';
import { CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import {
  ISSUE_STATUS_LABELS,
  PROJECT_STAGE_LABELS,
  type IssueRecord,
  type ProjectDetail,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
import { StatusPill, issueTone, stageTone } from '@client/src/components/common/StatusPill';
import { CreateIssueDialog, ResolveIssueDialog } from './IssueDialogs';
import { formatDay, formatDateTime } from './utils';

interface ProgressTabProps {
  project: ProjectDetail;
  onOpenStageDialog: () => void;
}

const MetaDot = () => <span className="text-border">·</span>;

const ProgressTab = ({ project, onOpenStageDialog }: ProgressTabProps) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [resolveTarget, setResolveTarget] = useState<IssueRecord | null>(null);

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="PRJ-03 / HIS-04"
        title="进度记录"
        description="每次更新阶段都会生成一条进展记录，按发生时间倒序展示。"
        actions={
          <Button size="sm" onClick={onOpenStageDialog}>
            <RefreshCw className="size-3.5" />
            记录进度
          </Button>
        }
        bodyClassName="p-0"
      >
        {project.progressLogs.length === 0 ? (
          <div className="px-4 py-3.5">
            <EmptyState
              compact
              title="暂无进度记录"
              description="点击「记录进度」登记本阶段实际进展与成果。"
            />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {project.progressLogs.map((log) => (
              <li
                key={log.id}
                className="px-4 py-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <StatusPill tone={stageTone(log.stage)}>
                    {PROJECT_STAGE_LABELS[log.stage]}
                  </StatusPill>
                  <span className="tnum text-[11px] text-muted-foreground">
                    {formatDay(log.occurredAt)}
                  </span>
                  <MetaDot />
                  <span className="tnum text-[11px] text-muted-foreground">
                    进度 {log.progress}%
                  </span>
                  {log.isHistory ? (
                    <StatusPill tone="highlight" dot={false}>
                      历史基线
                    </StatusPill>
                  ) : null}
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    经办人 {log.operatorName ?? '—'}
                  </span>
                </div>
                <p className="mt-1.5 break-words text-[13px] leading-relaxed text-foreground">
                  {log.content}
                </p>
                {log.achievements ? (
                  <p className="mt-1 break-words text-[12px] leading-relaxed text-muted-foreground">
                    相关成果：{log.achievements}
                  </p>
                ) : null}
                {log.openIssues ? (
                  <p className="mt-0.5 break-words text-[12px] leading-relaxed text-status-warning">
                    待解决问题：{log.openIssues}
                  </p>
                ) : null}
                {log.nextUpdateAt ? (
                  <p className="tnum mt-1 text-[11px] text-muted-foreground">
                    预计下次更新 {formatDay(log.nextUpdateAt)}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        eyebrow="PRJ-06"
        title="问题与改进"
        description="记录原因、改进措施与实际结果，未解决项在项目侧栏累计。"
        actions={
          <Button size="sm" variant="outline" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" />
            新增问题
          </Button>
        }
        bodyClassName="p-0"
      >
        {project.issues.length === 0 ? (
          <div className="px-4 py-3.5">
            <EmptyState
              compact
              title="暂无问题记录"
              description="遇到配方、工艺或检测异常时，登记问题以便跟踪改进。"
            />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {project.issues.map((issue) => (
              <li
                key={issue.id}
                className="px-4 py-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={issueTone(issue.status)}>
                        {ISSUE_STATUS_LABELS[issue.status]}
                      </StatusPill>
                      <span className="text-[13px] font-medium text-foreground">
                        {issue.title}
                      </span>
                      {issue.isHistory ? (
                        <StatusPill tone="highlight" dot={false}>
                          历史基线
                        </StatusPill>
                      ) : null}
                    </div>
                    {issue.description ? (
                      <p className="break-words text-[12px] leading-relaxed text-muted-foreground">
                        {issue.description}
                      </p>
                    ) : null}
                  </div>
                  {issue.status === 'open' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[12px]"
                      onClick={() => setResolveTarget(issue)}
                    >
                      <CheckCircle2 className="size-3.5" />
                      标记已解决
                    </Button>
                  ) : null}
                </div>

                <dl className="mt-2 grid gap-x-5 gap-y-1 sm:grid-cols-2">
                  <div className="min-w-0">
                    <dt className="text-[11px] text-muted-foreground">原因</dt>
                    <dd className="break-words text-[12px] text-foreground">
                      {issue.cause ?? '—'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[11px] text-muted-foreground">改进措施</dt>
                    <dd className="break-words text-[12px] text-foreground">
                      {issue.action ?? '—'}
                    </dd>
                  </div>
                  <div className="min-w-0 sm:col-span-2">
                    <dt className="text-[11px] text-muted-foreground">实际结果</dt>
                    <dd className="break-words text-[12px] text-foreground">
                      {issue.result ?? '—'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="tnum">发生 {formatDay(issue.occurredAt)}</span>
                  {issue.relatedLabel ? <span>关联 {issue.relatedLabel}</span> : null}
                  <span>经办人 {issue.operatorName ?? '—'}</span>
                  {issue.resolvedAt ? (
                    <span className="tnum">
                      解决于 {formatDateTime(issue.resolvedAt)}
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <CreateIssueDialog
        projectId={project.id}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
      <ResolveIssueDialog
        projectId={project.id}
        issue={resolveTarget}
        onOpenChange={(open) => {
          if (!open) setResolveTarget(null);
        }}
      />
    </div>
  );
};

export default ProgressTab;
