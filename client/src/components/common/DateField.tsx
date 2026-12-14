import { useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import dayjs from 'dayjs';
import { Button } from '@client/src/components/ui/button';
import { Calendar } from '@client/src/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@client/src/components/ui/popover';

interface DateFieldProps {
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  allowClear?: boolean;
}

const DateField = ({
  value,
  onChange,
  placeholder = '选择日期',
  disabled = false,
  className = '',
  allowClear = true,
}: DateFieldProps) => {
  const [open, setOpen] = useState(false);
  const selected = value ? dayjs(value).toDate() : undefined;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            className="h-9 w-full justify-start gap-2 font-normal"
          >
            <CalendarDays className="size-3.5 text-muted-foreground" />
            <span className={value ? 'tnum text-foreground' : 'text-muted-foreground'}>
              {value ? dayjs(value).format('YYYY-MM-DD') : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              onChange(date ? dayjs(date).format('YYYY-MM-DD') : null);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {allowClear && value ? (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="清除日期"
          className="size-8 shrink-0"
          onClick={() => onChange(null)}
        >
          <X className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
};

export default DateField;
