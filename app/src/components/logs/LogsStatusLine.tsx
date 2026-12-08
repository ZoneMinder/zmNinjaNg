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
  // null until the database has had its chance to open: the page can mount
  // first (it may be the route restored on startup).
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    store.initialize()
      .then(async () => {
        if (cancelled) return;
        setAvailable(store.available);
        if (!store.available) return;
        await store.flush();
        const n = await store.count();
        if (!cancelled) setCount(n);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [store, cleared]);

  const text = available === false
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
