/**
 * The height a locked montage template fills (refs #631): from the top of
 * the scroller's content box down to the window's bottom, less the app
 * main's bottom padding (the safe area). The scroller's own bottom is never
 * read: outside fullscreen the scroller is only as tall as its content, so
 * an empty grid (as after a reload) would measure 0 and stay there, and a
 * full one would make taller rows make a taller scroller.
 */

import { useEffect, useState } from 'react';

const px = (value: string) => parseFloat(value) || 0;

export function useFillHeight(scroller: HTMLElement | null): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!scroller) return;
    const main = scroller.closest('main');
    const measure = () => {
      const top = scroller.getBoundingClientRect().top + px(getComputedStyle(scroller).paddingTop);
      const bottom = window.innerHeight
        - px(getComputedStyle(scroller).paddingBottom)
        - (main ? px(getComputedStyle(main).paddingBottom) : 0);
      setHeight(Math.max(0, Math.floor(bottom - top)));
    };
    measure();
    window.addEventListener('resize', measure);
    // The toolbar above the grid can change height and move the top.
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    // A banner shown above the scroller (a stream error) moves it down without
    // resizing it, but it does grow the page around it.
    if (scroller.parentElement) observer.observe(scroller.parentElement);
    return () => {
      window.removeEventListener('resize', measure);
      observer.disconnect();
    };
  }, [scroller]);

  return height;
}
