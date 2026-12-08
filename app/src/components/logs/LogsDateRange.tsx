/**
 * Date and time range filter for the Logs page (refs #627).
 *
 * The fields are uncontrolled and keyed by the page's value, like the Events
 * filter (refs #495): typing never rewrites the DOM value, and a quick range
 * or Clear from the page still replaces it. A typed value reaches the page on
 * Enter or when focus leaves a field.
 */
import { useRef } from 'react';
import { CalendarRange } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { QuickDateRangeButtons } from '../ui/quick-date-range-buttons';
import { DateTimeField } from '../events/DateTimeField';
import { formatLocalDateTimeSeconds } from '../../lib/time';

interface LogsDateRangeProps {
  /** datetime-local values; empty string means open-ended on that side. */
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
  /** Start is after end: nothing is fetched or shown. */
  invalid: boolean;
}

export function LogsDateRange({ start, end, onChange, invalid }: LogsDateRangeProps) {
  const { t } = useTranslation();
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const active = start !== '' || end !== '';

  const apply = () => {
    const nextStart = startRef.current?.value ?? start;
    const nextEnd = endRef.current?.value ?? end;
    if (nextStart !== start || nextEnd !== end) onChange(nextStart, nextEnd);
  };

  const clear = () => {
    if (startRef.current) startRef.current.value = '';
    if (endRef.current) endRef.current.value = '';
    onChange('', '');
  };

  const onEnter = (e: { key: string }) => {
    if (e.key === 'Enter') apply();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={active ? 'default' : 'outline'}
          aria-pressed={active}
          size="sm"
          className="h-8 gap-1"
          data-testid="logs-range-trigger"
        >
          <CalendarRange className="h-3 w-3" />
          <span className="text-xs">{t('logs.range_label')}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="end" data-testid="logs-range-panel">
        <div className="grid gap-2" onBlur={apply}>
          <DateTimeField
            key={`start-${start}`}
            id="logs-range-start"
            label={t('events.start')}
            defaultValue={start}
            inputRef={startRef}
            onKeyDown={onEnter}
            testId="logs-range-start"
          />
          <DateTimeField
            key={`end-${end}`}
            id="logs-range-end"
            label={t('events.end')}
            defaultValue={end}
            inputRef={endRef}
            onKeyDown={onEnter}
            testId="logs-range-end"
          />
          {invalid && (
            <p className="text-xs text-destructive" role="alert" data-testid="logs-range-invalid">
              {t('logs.range_invalid')}
            </p>
          )}
          <Label className="text-xs text-muted-foreground">{t('events.quick_ranges')}</Label>
          <QuickDateRangeButtons
            onRangeSelect={({ start: s, end: e }) =>
              onChange(formatLocalDateTimeSeconds(s), formatLocalDateTimeSeconds(e))
            }
          />
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={clear}
            disabled={!active}
            data-testid="logs-range-clear"
          >
            {t('common.clear')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
