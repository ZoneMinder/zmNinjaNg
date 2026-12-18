/**
 * Tests for the PinPad auto-submit timer.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PinPad } from '../PinPad';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: { seconds?: number }) => (params?.seconds != null ? `${key} ${params.seconds}` : key),
  }),
}));

function enterPin(pin: string): void {
  for (const digit of pin) {
    fireEvent.click(screen.getByTestId(`kiosk-pin-digit-${digit}`));
  }
}

describe('PinPad', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Neither message was announced; the cooldown, once announced, must not be
  // read out again on every one-second tick (refs #643 P8-11).
  it('[A38] announces a wrong PIN as an alert', () => {
    render(<PinPad mode="unlock" onSubmit={() => {}} onCancel={() => {}} error="kiosk.wrong_pin" />);
    expect(screen.getByRole('alert').textContent).toBe('kiosk.wrong_pin');
  });

  it('[A38] announces the cooldown once, not on each tick', () => {
    const { rerender } = render(<PinPad mode="unlock" onSubmit={() => {}} onCancel={() => {}} cooldownSeconds={30} />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('kiosk.pin_cooldown 30');
    rerender(<PinPad mode="unlock" onSubmit={() => {}} onCancel={() => {}} cooldownSeconds={29} />);
    expect(screen.getByRole('alert')).toBe(alert);
    expect(alert.textContent).toBe('kiosk.pin_cooldown 30');
  });

  it('auto-submits 100ms after the fourth digit', () => {
    const onSubmit = vi.fn();
    render(<PinPad mode="unlock" onSubmit={onSubmit} onCancel={() => {}} />);

    enterPin('1234');
    expect(onSubmit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('1234');
  });

  it('does not submit when unmounted before the timer fires', () => {
    const onSubmit = vi.fn();
    const { unmount } = render(
      <PinPad mode="unlock" onSubmit={onSubmit} onCancel={() => {}} />
    );

    enterPin('1234');
    unmount();

    vi.advanceTimersByTime(200);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('[A24] takes four more digits after a second wrong PIN with the same error text', () => {
    const onSubmit = vi.fn();
    const { rerender } = render(
      <PinPad mode="unlock" onSubmit={onSubmit} onCancel={() => {}} error={null} />
    );

    enterPin('1111');
    vi.advanceTimersByTime(100);
    rerender(<PinPad mode="unlock" onSubmit={onSubmit} onCancel={() => {}} error="wrong" />);

    enterPin('2222');
    vi.advanceTimersByTime(100);
    rerender(<PinPad mode="unlock" onSubmit={onSubmit} onCancel={() => {}} error="wrong" />);

    enterPin('3333');
    vi.advanceTimersByTime(100);
    expect(onSubmit).toHaveBeenCalledTimes(3);
    expect(onSubmit).toHaveBeenLastCalledWith('3333');
  });
});
