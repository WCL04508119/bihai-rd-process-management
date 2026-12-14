import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { FileSearch } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}

const EmptyState = ({
  icon: Icon = FileSearch,
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) => {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/40 text-center ${
        compact ? 'gap-2 px-4 py-8' : 'gap-3 px-6 py-14'
      }`}
    >
      <div className="flex size-10 items-center justify-center rounded-md border border-border bg-card text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <div className="space-y-1">
        <div className="text-[14px] font-medium text-foreground">{title}</div>
        {description ? (
          <p className="mx-auto max-w-md text-[12px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
};

export default EmptyState;
