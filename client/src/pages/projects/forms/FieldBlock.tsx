import type { ReactNode } from 'react';
import { Label } from '@client/src/components/ui/label';

interface FieldBlockProps {
  /** 容器 id，用于提交时滚动定位到第一个错误项 */
  id?: string;
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

const FieldBlock = ({
  id,
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className = '',
  children,
}: FieldBlockProps) => (
  <div id={id} className={`space-y-1.5 ${className}`}>
    <Label htmlFor={htmlFor} className="text-[14px] leading-none text-foreground">
      <span>
        {label}
        {required ? <span className="text-destructive">*</span> : null}
      </span>
    </Label>
    {children}
    {hint ? (
      <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
    ) : null}
    {error ? <p className="text-[11px] leading-relaxed text-destructive">{error}</p> : null}
  </div>
);

export default FieldBlock;
