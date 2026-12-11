import { ScrollText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatAppDateTime } from '../../lib/format-date-time';

interface LogsEmptyStateProps {
  /** Range start is after its end. */
  rangeInvalid: boolean;
  /** A range is set on the App tab and nothing in it matched. */
  rangeActive: boolean;
  /** Time of the oldest entry that was searched, when there is one. */
  oldestMs: number | undefined;
  source: 'zmng' | 'server';
  settings: Parameters<typeof formatAppDateTime>[1];
}

export function LogsEmptyState({ rangeInvalid, rangeActive, oldestMs, source, settings }: LogsEmptyStateProps) {
  const { t } = useTranslation();
  const message = rangeInvalid
    ? t('logs.range_invalid')
    : source === 'server'
      ? t('logs.no_server_logs')
      : rangeActive && oldestMs !== undefined
        ? t('logs.range_empty', { date: formatAppDateTime(new Date(oldestMs), settings) })
        : t('logs.no_logs_available');
  return (
    <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8" data-testid="logs-empty-state">
      <ScrollText className="h-12 w-12 mb-4 opacity-20" />
      <p>{message}</p>
    </div>
  );
}
