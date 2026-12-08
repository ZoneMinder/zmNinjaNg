/**
 * The line above the Logs page list: how many app log entries are saved on
 * this device and the cap, or that nothing is saved because the log database
 * could not open (refs #627). The count is read when the page opens and after
 * Clear, not on every new line.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getLogFile } from '../../lib/log-file';
import { useLogSettingsStore } from '../../stores/logSettings';

export function LogsStatusLine({ cleared }: { cleared: boolean }) {
  const { t } = useTranslation();
  const store = getLogFile();
  const max = useLogSettingsStore((s) => s.maxEntries);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!store.available) return;
    let cancelled = false;
    store.flush()
      .then(() => store.count())
      .then((n) => { if (!cancelled) setCount(n); }, () => undefined);
    return () => { cancelled = true; };
  }, [store, store.available, cleared]);

  const text = !store.available
    ? t('logs.storage_unavailable')
    : count === null
      ? ''
      : t('logs.entries_count', { current: count.toLocaleString(), max: max.toLocaleString() });
  return (
    <div className="text-xs text-muted-foreground px-1 py-1 shrink-0 min-h-6" data-testid="logs-status-line">
      {text}
    </div>
  );
}
