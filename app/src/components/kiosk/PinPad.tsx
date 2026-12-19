/**
 * PIN Pad Component
 *
 * A numeric keypad dialog for setting and entering a 4-digit kiosk PIN.
 * Three modes: 'set' (first-time), 'confirm' (verify set PIN), 'unlock' (enter to unlock).
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Delete } from 'lucide-react';
import { KIOSK, Z_INDEX } from '../../lib/zmninja-ng-constants';

export type PinPadMode = 'set' | 'confirm' | 'unlock';

interface PinPadProps {
  mode: PinPadMode;
  onSubmit: (pin: string) => void;
  onCancel: () => void;
  error?: string | null;
  cooldownSeconds?: number;
}

const PIN_LENGTH = 4;

export function PinPad({ mode, onSubmit, onCancel, error, cooldownSeconds }: PinPadProps) {
  const { t } = useTranslation();
  const [pin, setPinState] = useState('');
  // Mirrors `pin` so quick presses read the latest digits outside an updater.
  const pinRef = useRef('');
  const setPin = useCallback((next: string) => {
    pinRef.current = next;
    setPinState(next);
  }, []);
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset pin when mode or error changes
  useEffect(() => {
    setPin('');
  }, [mode, error, setPin]);

  // Clear any pending auto-submit timer on unmount
  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) clearTimeout(submitTimerRef.current);
    };
  }, []);

  const title =
    mode === 'set'
      ? t('kiosk.set_pin_title')
      : mode === 'confirm'
        ? t('kiosk.confirm_pin_title')
        : t('kiosk.enter_pin_title');

  const handleDigit = useCallback((digit: string) => {
    const prev = pinRef.current;
    if (prev.length >= PIN_LENGTH) return;
    const next = prev + digit;
    setPin(next);
    if (next.length === PIN_LENGTH) {
      // Auto-submit when 4 digits entered, then clear: a repeated error string
      // does not re-run the reset effect, so the pad clears itself here.
      if (submitTimerRef.current !== null) clearTimeout(submitTimerRef.current);
      submitTimerRef.current = setTimeout(() => {
        onSubmit(next);
        setPin('');
      }, KIOSK.pinAutoSubmitDelayMs);
    }
  }, [onSubmit, setPin]);

  const handleDelete = useCallback(() => {
    setPin(pinRef.current.slice(0, -1));
  }, [setPin]);

  const isCooling = cooldownSeconds != null && cooldownSeconds > 0;
  // The visible countdown ticks every second; a screen reader hears the
  // length once, when the cooldown starts (refs #643 P8-11).
  const [announcedCooldown, setAnnouncedCooldown] = useState<number | null>(null);
  if (isCooling && announcedCooldown === null) setAnnouncedCooldown(cooldownSeconds);
  if (!isCooling && announcedCooldown !== null) setAnnouncedCooldown(null);

  // Handle keyboard input for PIN entry
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCooling) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        e.stopPropagation();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        handleDelete();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleDigit, handleDelete, onCancel, isCooling]);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      style={{ zIndex: Z_INDEX.kioskPinPad }}
      data-testid="kiosk-pin-pad"
    >
      <div className="bg-card rounded-2xl p-6 w-[280px] shadow-2xl">
        <h2 className="text-base font-semibold text-center mb-1">{title}</h2>

        {/* PIN dots */}
        <div className="flex justify-center gap-3 my-4" data-testid="kiosk-pin-input">
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full border-2 transition-colors ${
                i < pin.length
                  ? 'bg-primary border-primary'
                  : 'border-muted-foreground/40'
              }`}
            />
          ))}
        </div>

        {/* Error message */}
        {error && (
          <p role="alert" className="text-destructive text-xs text-center mb-2">{error}</p>
        )}

        {/* Cooldown message */}
        {isCooling && (
          <>
            <p aria-hidden="true" className="text-destructive text-xs text-center mb-2">
              {t('kiosk.pin_cooldown', { seconds: cooldownSeconds })}
            </p>
            <p role="alert" className="sr-only">
              {t('kiosk.pin_cooldown', { seconds: announcedCooldown ?? cooldownSeconds })}
            </p>
          </>
        )}

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <Button
              key={digit}
              variant="outline"
              className="h-12 text-lg font-medium"
              onClick={() => handleDigit(digit)}
              disabled={isCooling}
              data-testid={`kiosk-pin-digit-${digit}`}
            >
              {digit}
            </Button>
          ))}
          <Button
            variant="ghost"
            className="h-12 text-sm"
            onClick={onCancel}
            data-testid="kiosk-pin-cancel"
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="outline"
            className="h-12 text-lg font-medium"
            onClick={() => handleDigit('0')}
            disabled={isCooling}
            data-testid="kiosk-pin-digit-0"
          >
            0
          </Button>
          <Button
            variant="ghost"
            className="h-12"
            onClick={handleDelete}
            disabled={isCooling}
            title={t('kiosk.pin_backspace')}
            aria-label={t('kiosk.pin_backspace')}
            data-testid="kiosk-pin-delete"
          >
            <Delete className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
