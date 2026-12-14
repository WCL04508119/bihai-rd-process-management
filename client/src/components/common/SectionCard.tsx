import type { ReactNode } from 'react';

interface SectionCardProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  eyebrow?: string;
}

const SectionCard = ({
  title,
  description,
  actions,
  children,
  className = '',
  bodyClassName = '',
  eyebrow,
}: SectionCardProps) => (
  <section className={`rounded-md border border-border bg-card ${className}`}>
    {title || actions ? (
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0 space-y-0.5">
          {eyebrow ? (
            <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {eyebrow}
            </div>
          ) : null}
          {title ? <h2 className="text-[14px] font-medium text-foreground">{title}</h2> : null}
          {description ? (
            <p className="text-[12px] leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
    ) : null}
    <div className={`px-4 py-3.5 ${bodyClassName}`}>{children}</div>
  </section>
);

export default SectionCard;
