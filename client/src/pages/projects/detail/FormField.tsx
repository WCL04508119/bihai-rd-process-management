import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@client/src/components/ui/alert';

interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}

export const FormField = ({ label, required = false, hint, children }: FormFieldProps) => (
  <div className="space-y-1.5">
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[12px] text-muted-foreground">
        {label}
        {required ? <span className="text-status-overdue"> *</span> : null}
      </span>
      {hint ? <span className="text-[11px] text-muted-foreground">{hint}</span> : null}
    </div>
    {children}
  </div>
);

export const FormAlert = ({ message }: { message: string | null }) =>
  message ? (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>提交失败</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  ) : null;

export default FormField;
