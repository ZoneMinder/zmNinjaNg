/**
 * D-pad key event router for TV mode.
 *
 * Screens register a map of key → handler. Unhandled keys pass through
 * to WebView spatial navigation. Enter on non-native elements synthesizes a click.
 */

import { useEffect, useRef } from 'react';
import { useTvMode } from './useTvMode';

type DpadKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Enter';

export type TvKeyMap = Partial<Record<DpadKey, () => void>>;

/** Elements that natively handle Enter: don't synthesize a click on these. */
const NATIVE_ENTER_TAGS = new Set(['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA']);

/** Keys pressed inside these belong to the control, not to the screen's map. */
const OWN_KEYS_SELECTOR =
  'button, a, input, select, textarea, dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

export function useTvKeyHandler(keyMap: TvKeyMap) {
  const { isTvMode } = useTvMode();
  const keyMapRef = useRef(keyMap);
  keyMapRef.current = keyMap;

  useEffect(() => {
    if (!isTvMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const key = e.key as DpadKey;
      const handler = keyMapRef.current[key];
      const target = e.target instanceof Element ? e.target : null;

      // Tiles are role="button" divs, so they keep the mapped keys.
      if (handler && !target?.closest(OWN_KEYS_SELECTOR)) {
        e.preventDefault();
        handler();
        return;
      }

      // Enter fallback: synthesize click on focused non-native elements
      if (key === 'Enter') {
        const el = document.activeElement;
        if (el && !NATIVE_ENTER_TAGS.has(el.tagName)) {
          e.preventDefault();
          (el as HTMLElement).click();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTvMode]);
}
