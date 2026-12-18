/**
 * Settings Layout Components
 *
 * Shared layout primitives used across all settings sections.
 */

import type React from 'react';
import { Children, createContext, isValidElement, useContext, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { STORAGE_KEYS } from '../../lib/zmninja-ng-constants';
import { SettingsAggregateContext, useSettingsSearching } from './settings-search';
import { ControlLabelContext } from '../ui/control-label';

/**
 * A whole settings section behind its own header. The open state is remembered
 * per section id, so a user who collapses the parts they never touch keeps that
 * arrangement across visits and app restarts.
 *
 * Collapsed content is unmounted rather than hidden, which is what makes
 * collapsing worth doing here: a closed Assistant section stops probing its
 * backend. A search shows every section's content, so it can match collapsed
 * ones, without touching the remembered state.
 */
export function CollapsibleSection({
  id,
  label,
  defaultOpen = true,
  children,
}: {
  /** Stable id: it keys the remembered open state, so renaming one forgets it. */
  id: string;
  label: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const storageKey = `${STORAGE_KEYS.settingsSectionOpenPrefix}${id}`;
  const [open, setOpen] = useState(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored === 'true') return true;
      if (stored === 'false') return false;
    } catch { /* ignore */ }
    return defaultOpen;
  });
  const searching = useSettingsSearching();
  const shown = open || searching;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    try { localStorage.setItem(storageKey, String(next)); } catch { /* ignore */ }
  };

  return (
    <section data-testid={`settings-section-${id}`} data-settings-section>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={shown}
        data-testid={`settings-section-${id}-toggle`}
        className="flex w-full items-center gap-1.5 text-sm font-semibold text-primary uppercase tracking-wide mb-2 cursor-pointer"
      >
        {shown ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <span data-settings-section-label>{label}</span>
      </button>
      {shown && children}
    </section>
  );
}

/** True for a SettingsSubCard placed in a SettingsCard, where with one
 *  profile selected it continues the card's rows. */
const InCardContext = createContext(false);

/**
 * A card of rows. A SettingsSubCard among its direct children continues the
 * card with one profile selected; while aggregating the card lifts it out to
 * sit below, behind its "For <name>" divider.
 */
export function SettingsCard({ children }: { children: React.ReactNode }) {
  const aggregating = useContext(SettingsAggregateContext);
  const all = Children.toArray(children);
  const isSub = (c: React.ReactNode) => isValidElement(c) && c.type === SettingsSubCard;
  const lifted = aggregating ? all.filter(isSub) : [];
  const rows = aggregating ? all.filter((c) => !isSub(c)) : all;
  const card = rows.length > 0 && (
    <div className="rounded-lg border bg-card divide-y" data-settings-card>
      <InCardContext.Provider value>{rows}</InCardContext.Provider>
    </div>
  );
  return lifted.length ? <>{card}{lifted}</> : card;
}

/** A row's label id names the row's control; see `ControlLabelContext`. */
export function SettingsRow({ children }: { children: React.ReactNode }) {
  const labelId = useId();
  return (
    <ControlLabelContext.Provider value={labelId}>
      <div className="flex items-center justify-between px-4 py-3 gap-3">
        {children}
      </div>
    </ControlLabelContext.Provider>
  );
}

export function RowLabel({ label, desc }: { label: string; desc?: string }) {
  const labelId = useContext(ControlLabelContext);
  return (
    <div className="min-w-0 flex-1">
      <div id={labelId} className="text-sm font-medium">{label}</div>
      {desc && <div className="text-xs text-muted-foreground">{desc}</div>}
    </div>
  );
}

/**
 * Rows that belong to one server (or, for the aggregate-only knobs, to the
 * aggregate). With one profile selected they are plain rows: placed in a
 * SettingsCard they continue that card, and on their own they get a card.
 * While aggregating, a quiet "For <name>" divider marks where they start,
 * with the rows in their own card below it; the divider is a section label to
 * search, so it stays above any of its rows that match, and searching the
 * name shows every row under it.
 */
export function SettingsSubCard({
  name,
  testId,
  children,
}: {
  name: string;
  testId: 'settings-server-subcard' | 'settings-aggregate-subcard';
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const aggregating = useContext(SettingsAggregateContext);
  const inCard = useContext(InCardContext);
  if (!aggregating) {
    // In a card this is one of its rows (so the card's divider runs above
    // it) holding the server rows; search treats it as a card of its own.
    return inCard ? (
      <div className="divide-y" data-settings-rows data-testid={testId}>{children}</div>
    ) : (
      <div data-testid={testId}><SettingsCard>{children}</SettingsCard></div>
    );
  }
  const label = t('settings.server_rows_for', { name });
  return (
    <div className="space-y-3" data-settings-section data-testid={testId}>
      <div className="flex min-w-0 items-center gap-2 px-1" title={label}>
        <span
          className="min-w-0 truncate text-xs text-muted-foreground"
          data-settings-section-label
          data-testid="settings-subcard-name"
        >
          {label}
        </span>
        <div className="h-px min-w-4 flex-1 bg-border" aria-hidden="true" />
      </div>
      <SettingsCard>{children}</SettingsCard>
    </div>
  );
}
