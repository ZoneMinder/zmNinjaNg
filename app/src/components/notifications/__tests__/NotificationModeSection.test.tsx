/**
 * The two mode cards differed only by border colour, so a screen reader could
 * not tell which notification mode was active (refs #643 P3-2).
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NotificationModeSection } from '../NotificationModeSection';
import type { NotificationSettings } from '../../../stores/notifications';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

function renderSection(notificationMode: 'es' | 'direct') {
  render(
    <NotificationModeSection
      settings={{ enabled: true, notificationMode } as NotificationSettings}
      directModeAvailable
      profileId="p1"
      onModeChange={vi.fn()}
      onUpdateSettings={vi.fn()}
      onPollingIntervalRestart={vi.fn()}
    />
  );
}

describe('NotificationModeSection', () => {
  it('[A36] announces the chosen mode as pressed', () => {
    renderSection('direct');
    expect(screen.getByRole('button', { pressed: true })).toBe(screen.getByTestId('notification-mode-direct'));
    expect(screen.getByTestId('notification-mode-es')).toHaveAttribute('aria-pressed', 'false');
  });
});
