import { useAppUserOptions } from '@client/src/hooks/useAppUserOptions';
import { cn } from '@client/src/lib/utils';

interface AppUserTextProps {
  id: string | null;
  name?: string | null;
  className?: string;
}

export const AppUserText = ({ id, name, className }: AppUserTextProps) => {
  const { data } = useAppUserOptions();
  const resolved =
    name && name.trim().length > 0
      ? name
      : (data?.find((user) => user.id === id)?.displayName ?? null);
  if (!resolved) {
    return <span className={cn('text-muted-foreground', className)}>{id ? '历史账号' : '—'}</span>;
  }
  return <span className={className}>{resolved}</span>;
};

interface AppUserNamesProps {
  ids: string[];
  className?: string;
}

export const AppUserNames = ({ ids, className }: AppUserNamesProps) => {
  const { data } = useAppUserOptions();
  if (ids.length === 0) return <span className={cn('text-muted-foreground', className)}>—</span>;
  const names = ids.map((id) => data?.find((user) => user.id === id)?.displayName ?? '历史账号');
  return <span className={className}>{names.join('、')}</span>;
};

export default AppUserText;
