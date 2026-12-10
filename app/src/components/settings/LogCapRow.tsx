/**
 * "Saved log entries": how many app log entries this device keeps (refs
 * #627). A device setting in its own store (stores/logSettings.ts), like
 * "Show developer notices". Saved, and clamped, when the field is left or on
 * Enter, so typing "5" on the way to "5000" isn't clamped mid-entry.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '../ui/input';
import { SettingsRow, RowLabel } from './SettingsLayout';
import { useLogSettingsStore } from '../../stores/logSettings';
import { LOG_STORE } from '../../lib/zmninja-ng-constants';

export function LogCapRow() {
  const { t } = useTranslation();
  const maxEntries = useLogSettingsStore((s) => s.maxEntries);
  const setMaxEntries = useLogSettingsStore((s) => s.setMaxEntries);
  // What the user is typing; null shows the saved value.
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft !== null && draft.trim() !== '') setMaxEntries(Number(draft));
    setDraft(null);
  };

  return (
    <SettingsRow>
      <RowLabel
        label={t('settings.log_max_entries')}
        desc={t('settings.log_max_entries_desc', {
          min: LOG_STORE.minEntries.toLocaleString(),
          max: LOG_STORE.maxEntries.toLocaleString(),
        })}
      />
      <Input
        id="log-max-entries"
        type="number"
        inputMode="numeric"
        min={LOG_STORE.minEntries}
        max={LOG_STORE.maxEntries}
        step={LOG_STORE.minEntries}
        value={draft ?? String(maxEntries)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
        aria-label={t('settings.log_max_entries')}
        className="w-28"
        data-testid="settings-log-max-entries"
      />
    </SettingsRow>
  );
}
