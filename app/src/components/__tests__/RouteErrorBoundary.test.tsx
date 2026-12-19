/**
 * "Go to home" on the route error page. The packaged desktop app loads from
 * a file, so setting location.href to '/' sent it to the root of the disk.
 * The app routes by hash, so the button changes the hash and keeps the path.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../lib/logger', () => ({
  log: { errorBoundary: vi.fn() },
  LogLevel: { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 },
}));
vi.mock('react-i18next', () => ({
  withTranslation: () => (C: React.ComponentType<Record<string, unknown>>) =>
    (props: Record<string, unknown>) => <C {...props} t={(k: string) => k} />,
}));

import { RouteErrorBoundary } from '../RouteErrorBoundary';

let broken = true;
function Page() {
  if (broken) throw new Error('render failed');
  return <p>home page</p>;
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('RouteErrorBoundary', () => {
  it('[A21] "Go to home" sets the hash to #/ and leaves the path alone', () => {
    window.history.replaceState(null, '', '/app/index.html#/events/12');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <RouteErrorBoundary routePath="/events/:id">
        <Page />
      </RouteErrorBoundary>
    );

    broken = false;
    fireEvent.click(screen.getByRole('button', { name: 'error.go_to_home' }));

    expect(window.location.hash).toBe('#/');
    expect(window.location.pathname).toBe('/app/index.html');
  });
});
