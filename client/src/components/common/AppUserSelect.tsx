import { useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import type { AppUserOption } from '@shared/api.interface';
import { useAppUserOptions } from '@client/src/hooks/useAppUserOptions';
import { cn } from '@client/src/lib/utils';
import { Button } from '@client/src/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@client/src/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@client/src/components/ui/popover';
import { Skeleton } from '@client/src/components/ui/skeleton';

const matches = (user: AppUserOption, keyword: string): boolean => {
  const text = `${user.displayName} ${user.department ?? ''}`.toLowerCase();
  return text.includes(keyword.trim().toLowerCase());
};

export interface AppUserSelectProps {
  value: string | null;
  onChange: (value: string | null) => void;
  onSelectUser?: (user: AppUserOption | null) => void;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
}

export const AppUserSelect = ({
  value,
  onChange,
  onSelectUser,
  placeholder = '选择人员',
  disabled = false,
  clearable = true,
  className,
}: AppUserSelectProps) => {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const { data, isLoading } = useAppUserOptions();
  const options = data ?? [];
  const selected = options.find((user) => user.id === value) ?? null;

  const apply = (next: AppUserOption | null) => {
    onChange(next?.id ?? null);
    onSelectUser?.(next);
    setOpen(false);
    setKeyword('');
  };

  if (isLoading) return <Skeleton className={cn('h-9 w-full', className)} />;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={placeholder}
            disabled={disabled}
            className="h-9 w-full justify-between px-2.5 text-[13px] font-normal"
          >
            <span className={cn('truncate', !selected && 'text-muted-foreground')}>
              {selected ? selected.displayName : placeholder}
            </span>
            <ChevronsUpDown className="ml-1 size-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[260px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder="搜索姓名或部门"
              value={keyword}
              onValueChange={setKeyword}
            />
            <CommandList>
              <CommandEmpty>没有匹配的账号</CommandEmpty>
              <CommandGroup>
                {options
                  .filter((user) => matches(user, keyword))
                  .map((user) => (
                    <CommandItem
                      key={user.id}
                      value={user.id}
                      onSelect={() => apply(user)}
                      className="flex items-center gap-2 text-[13px]"
                    >
                      <Check
                        className={cn(
                          'size-3.5 shrink-0',
                          value === user.id ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <span className="truncate">{user.displayName}</span>
                      {user.department ? (
                        <span className="ml-auto truncate text-[11px] text-muted-foreground">
                          {user.department}
                        </span>
                      ) : null}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {clearable && selected && !disabled ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="清除已选人员"
          className="size-8 shrink-0 text-muted-foreground"
          onClick={() => apply(null)}
        >
          <X className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
};

export interface AppUserMultiSelectProps {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const AppUserMultiSelect = ({
  value,
  onChange,
  placeholder = '选择人员',
  disabled = false,
  className,
}: AppUserMultiSelectProps) => {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const { data, isLoading } = useAppUserOptions();
  const options = data ?? [];
  const selected = options.filter((user) => value.includes(user.id));
  const unknownCount = value.filter((id) => !options.some((user) => user.id === id)).length;

  const toggle = (user: AppUserOption) => {
    if (value.includes(user.id)) {
      onChange(value.filter((id) => id !== user.id));
    } else {
      onChange([...value, user.id]);
    }
  };

  if (isLoading) return <Skeleton className={cn('h-9 w-full', className)} />;

  return (
    <div className={cn('space-y-1.5', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={placeholder}
            disabled={disabled}
            className="h-9 w-full justify-between px-2.5 text-[13px] font-normal"
          >
            <span className={cn('truncate', value.length === 0 && 'text-muted-foreground')}>
              {value.length > 0 ? `已选 ${value.length} 人` : placeholder}
            </span>
            <ChevronsUpDown className="ml-1 size-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder="搜索姓名或部门"
              value={keyword}
              onValueChange={setKeyword}
            />
            <CommandList>
              <CommandEmpty>没有匹配的账号</CommandEmpty>
              <CommandGroup>
                {options
                  .filter((user) => matches(user, keyword))
                  .map((user) => (
                    <CommandItem
                      key={user.id}
                      value={user.id}
                      onSelect={() => toggle(user)}
                      className="flex items-center gap-2 text-[13px]"
                    >
                      <Check
                        className={cn(
                          'size-3.5 shrink-0',
                          value.includes(user.id) ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <span className="truncate">{user.displayName}</span>
                      {user.department ? (
                        <span className="ml-auto truncate text-[11px] text-muted-foreground">
                          {user.department}
                        </span>
                      ) : null}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {selected.map((user) => (
            <span
              key={user.id}
              className="inline-flex items-center gap-1 rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[11px] text-foreground"
            >
              {user.displayName}
              {!disabled ? (
                <button
                  type="button"
                  aria-label={`移除 ${user.displayName}`}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => onChange(value.filter((id) => id !== user.id))}
                >
                  <X className="size-3" />
                </button>
              ) : null}
            </span>
          ))}
        </div>
      ) : null}
      {unknownCount > 0 ? (
        <p className="text-[11px] text-muted-foreground">
          另有 {unknownCount} 位历史账号不在当前账号库中
        </p>
      ) : null}
    </div>
  );
};
