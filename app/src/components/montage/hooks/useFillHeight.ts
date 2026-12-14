/**
 * The height a locked montage template fills (refs #631): from the top of
 * the scroller's content box down to the scroller's bottom or the window's,
 * whichever comes first. The window caps it because the scroller can grow
 * with its content; measured from the scroller alone, taller rows would make
 * a taller scroller and the rows would keep growing.
 */

import { useEffect, useState } from 'react';

export function useFillHeight(scroller: HTMLElement | null): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!scroller) return;
    const measure = () => {
      const rect = scroller.getBoundingClientRect();
      const style = getComputedStyle(scroller);
      const top = rect.top + (parseFloat(style.paddingTop) || 0);
      const bottom = Math.min(rect.bottom - (parseFloat(style.paddingBottom) || 0), window.innerHeight);
      setHeight(Math.max(0, Math.floor(bottom - top)));
    };
    measure();
    window.addEventListener('resize', measure);
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => {
      window.removeEventListener('resize', measure);
      observer.disconnect();
    };
  }, [scroller]);

  return height;
}
