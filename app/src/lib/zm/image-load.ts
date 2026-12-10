/**
 * Load a URL the way a monitor tile does: an `<img>` element, so the
 * browser's or WebView's own TLS and certificate rules apply (refs #629).
 * The element is never attached to the page.
 */
export type ImageLoadResult = 'loaded' | 'error' | 'timeout';

export function loadImage(url: string, timeoutMs: number): Promise<ImageLoadResult> {
  return new Promise((resolve) => {
    const img = new Image();
    const done = (result: ImageLoadResult) => {
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      img.src = '';
      resolve(result);
    };
    const timer = setTimeout(() => done('timeout'), timeoutMs);
    img.onload = () => done('loaded');
    img.onerror = () => done('error');
    img.src = url;
  });
}
