import type { ReactNode } from 'react';
import type {
  FileStatus,
  ProjectStage,
  ProjectStatus,
  QualifiedResult,
  SlotStatus,
} from '@shared/api.interface';

export type Tone = 'progress' | 'warning' | 'danger' | 'success' | 'neutral' | 'highlight';

const TONE_CLASS: Record<Tone, string> = {
  progress: 'border-status-inprogress/30 bg-status-inprogress/10 text-status-inprogress',
  warning: 'border-status-warning/30 bg-status-warning/10 text-status-warning',
  danger: 'border-status-overdue/30 bg-status-overdue/10 text-status-overdue',
  success: 'border-status-done/30 bg-status-done/10 text-status-done',
  neutral: 'border-border bg-muted text-muted-foreground',
  highlight: 'border-highlight/30 bg-highlight/10 text-highlight',
};

const DOT_CLASS: Record<Tone, string> = {
  progress: 'bg-status-inprogress',
  warning: 'bg-status-warning',
  danger: 'bg-status-overdue',
  success: 'bg-status-done',
  neutral: 'bg-muted-foreground',
  highlight: 'bg-highlight',
};

interface StatusPillProps {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}

export const StatusPill = ({ tone = 'neutral', children, dot = true, className = '' }: StatusPillProps) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] leading-5 ${TONE_CLASS[tone]} ${className}`}
  >
    {dot ? <span className={`size-1.5 rounded-full ${DOT_CLASS[tone]}`} /> : null}
    {children}
  </span>
);

export const stageTone = (stage: ProjectStage): Tone => {
  if (stage === 'closed') return 'success';
  if (stage === 'initiation') return 'neutral';
  if (stage === 'inspection' || stage === 'trial') return 'highlight';
  return 'progress';
};

export const projectStatusTone = (status: ProjectStatus): Tone => {
  if (status === 'closed') return 'success';
  if (status === 'paused') return 'warning';
  return 'progress';
};

export const fileStatusTone = (status: FileStatus): Tone => {
  if (status === 'provided') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'na') return 'neutral';
  return 'danger';
};

export const slotStatusTone = (status: SlotStatus): Tone => {
  if (status === 'uploaded') return 'success';
  if (status === 'pending') return 'warning';
  return 'neutral';
};

export const qualifiedTone = (value: QualifiedResult): Tone => {
  if (value === 'qualified') return 'success';
  if (value === 'unqualified') return 'danger';
  if (value === 'pending') return 'warning';
  return 'neutral';
};

export const targetTone = (value: string): Tone => {
  if (value === 'achieved') return 'success';
  if (value === 'partial') return 'warning';
  if (value === 'failed') return 'danger';
  return 'neutral';
};

export const issueTone = (value: string): Tone => (value === 'resolved' ? 'success' : 'warning');
