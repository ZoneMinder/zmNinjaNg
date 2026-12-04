import { describe, it, expect } from 'vitest';
import {
  layoutShowsMoreBelowCue,
  resolveLastRouteSaveTarget,
  resolveResumeRoute,
  resolveStartRoute,
  resolveSwitchDestination,
  START_SCREENS,
  START_SCREEN_LAST_USED,
} from '../navigation';
import { ALL_PROFILES_ID, asProfileId, mintVirtualProfileId } from '../../api/types';

const P1 = asProfileId('p1');
const GROUP = mintVirtualProfileId();

describe('resolveLastRouteSaveTarget', () => {
  it('saves to the real profile in single mode', () => {
    expect(resolveLastRouteSaveTarget('/live-activity', false, null, P1)).toBe(P1);
  });

  // Aggregating: currentProfile is null (useCurrentProfile resolves it to null
  // for any aggregate id), so the old `currentProfile?.id` guard silently
  // dropped every route while aggregating - no page was ever remembered. This
  // is the fix: the active aggregate's own bucket. The single-mode id stays a
  // separate argument (AppLayout.tsx passes `currentProfile?.id`, undefined
  // while aggregating) so an aggregate can never fall back to it.
  it('saves to the ALL bucket in All Servers mode, never the single-mode profile id', () => {
    expect(resolveLastRouteSaveTarget('/live-activity', false, ALL_PROFILES_ID, undefined)).toBe(
      ALL_PROFILES_ID
    );
  });

  // Each group is its own aggregate with its own bucket, so it remembers its
  // own last page rather than sharing All Servers'.
  it("saves to the active group's bucket, not the ALL sentinel's", () => {
    expect(resolveLastRouteSaveTarget('/live-activity', false, GROUP, undefined)).toBe(GROUP);
  });

  it('excludes the setup/profile routes in both modes', () => {
    for (const path of ['/profiles/new', '/setup', '/profiles']) {
      expect(resolveLastRouteSaveTarget(path, false, null, P1)).toBeNull();
      expect(resolveLastRouteSaveTarget(path, false, ALL_PROFILES_ID, undefined)).toBeNull();
    }
  });

  it('excludes a notification-opened page in both modes', () => {
    expect(resolveLastRouteSaveTarget('/events/5', true, null, P1)).toBeNull();
    expect(resolveLastRouteSaveTarget('/events/5', true, ALL_PROFILES_ID, undefined)).toBeNull();
  });

  it('saves nothing when there is truly no profile selected yet', () => {
    expect(resolveLastRouteSaveTarget('/live-activity', false, null, undefined)).toBeNull();
  });
});

/**
 * Where a profile switch lands (refs #337).
 *
 * The app already remembers a page per profile (and per group), and reopens
 * on it at startup, but every switch hard-navigated to /monitors and threw
 * that away. Restoring it has one hazard: a saved page can name an entity
 * that only exists on the profile being left, so only section-level routes
 * come back.
 */
describe('resolveSwitchDestination', () => {
  it('returns the section the user was last on', () => {
    expect(resolveSwitchDestination('/events')).toBe('/events');
    expect(resolveSwitchDestination('/montage')).toBe('/montage');
    expect(resolveSwitchDestination('/timeline')).toBe('/timeline');
  });

  it('falls back to monitors when nothing was remembered', () => {
    expect(resolveSwitchDestination(undefined)).toBe('/monitors');
    expect(resolveSwitchDestination('')).toBe('/monitors');
  });

  // The ids belong to the profile being left: monitor 3 is a different camera
  // on the target, and /all/ deep routes name a profile that may not even be
  // in the new scope.
  it('drops a route naming an entity, in either mode', () => {
    for (const path of ['/monitors/3', '/events/91', '/all/monitors/p1/3', '/all/events/p1/91']) {
      expect(resolveSwitchDestination(path)).toBe('/monitors');
    }
  });

  // Kiosk is a locked full-screen mode, not a page: landing in it because the
  // last session ended there would strand the user right after a switch.
  it('never lands a switch in kiosk mode', () => {
    expect(resolveSwitchDestination('/kiosk')).toBe('/monitors');
  });

  it('drops a route that no longer exists', () => {
    expect(resolveSwitchDestination('/gone')).toBe('/monitors');
  });

  // '/' is the index redirect, and it redirects to lastRoute.
  it('never lands on the index redirect', () => {
    expect(resolveSwitchDestination('/')).toBe('/monitors');
  });
});

describe('resolveStartRoute', () => {
  it('opens the screen the user picked, whatever the last session used', () => {
    expect(resolveStartRoute('/timeline', '/events')).toBe('/timeline');
    expect(resolveStartRoute('/montage', undefined)).toBe('/montage');
  });

  it('reopens the last page when the setting is left on last-used', () => {
    expect(resolveStartRoute(START_SCREEN_LAST_USED, '/events')).toBe('/events');
  });

  // Last-used has always reopened deep routes, so a remembered monitor comes
  // back the way it did before this setting existed.
  it('reopens a remembered entity route under last-used', () => {
    expect(resolveStartRoute(START_SCREEN_LAST_USED, '/monitors/3')).toBe('/monitors/3');
  });

  it('falls back to monitors when nothing is remembered', () => {
    expect(resolveStartRoute(START_SCREEN_LAST_USED, undefined)).toBe('/monitors');
    expect(resolveStartRoute(START_SCREEN_LAST_USED, '')).toBe('/monitors');
  });

  // A screen removed from the app, or a hand-edited settings blob, must not
  // strand the app on a route that renders nothing.
  it('ignores a screen the picker does not offer', () => {
    expect(resolveStartRoute('/gone', '/events')).toBe('/events');
    expect(resolveStartRoute('/settings', '/events')).toBe('/events');
  });

  it('offers only section views, never an entity or kiosk route', () => {
    const paths = START_SCREENS.map((screen) => screen.path);
    expect(paths).toEqual(['/dashboard', '/monitors', '/montage', '/live-activity', '/events', '/timeline']);
  });
});

describe('resolveResumeRoute', () => {
  it('sends a long-away resume to the picked start screen', () => {
    expect(resolveResumeRoute('/timeline', '/monitors/3', false, false)).toBe('/timeline');
  });

  // Last-used means "stay where you were", which is what a resume already does.
  it('stays put when the setting is last-used or not a picker screen', () => {
    expect(resolveResumeRoute(START_SCREEN_LAST_USED, '/events', false, false)).toBeNull();
    expect(resolveResumeRoute('/settings', '/events', false, false)).toBeNull();
    expect(resolveResumeRoute(undefined, '/events', false, false)).toBeNull();
  });

  it('stays put when already on the start screen', () => {
    expect(resolveResumeRoute('/montage', '/montage', false, false)).toBeNull();
  });

  // A notification tap is what woke the app, so its event page wins.
  it('stays on a page a notification opened', () => {
    expect(resolveResumeRoute('/montage', '/events/42', true, false)).toBeNull();
  });

  it('never leaves a locked kiosk or a half-filled profile form', () => {
    expect(resolveResumeRoute('/montage', '/monitors', false, true)).toBeNull();
    expect(resolveResumeRoute('/montage', '/profiles/new', false, false)).toBeNull();
    expect(resolveResumeRoute('/montage', '/profiles/p1/edit', false, false)).toBeNull();
  });
});

describe('layoutShowsMoreBelowCue', () => {
  it('shows on pages of stacked sections', () => {
    for (const path of ['/server', '/settings', '/profiles', '/notifications', '/timeline', '/monitors/3', '/developer-notice']) {
      expect(layoutShowsMoreBelowCue(path, false), path).toBe(true);
    }
  });

  it('shows on lists that scroll in <main>', () => {
    for (const path of ['/monitors', '/notifications/history', '/live-activity/']) {
      expect(layoutShowsMoreBelowCue(path, false), path).toBe(true);
    }
  });

  // Montage has its own scroll pad and pinch zoom.
  it('skips montage', () => {
    expect(layoutShowsMoreBelowCue('/montage', false)).toBe(false);
  });

  // These scroll inside their own container and mount the cue there; a
  // second one on <main> would stack on top of it.
  it('skips pages that mount the cue on their own scroller', () => {
    for (const path of ['/events/12', '/all/events/p1/12', '/dashboard', '/events', '/logs/']) {
      expect(layoutShowsMoreBelowCue(path, false), path).toBe(false);
    }
  });

  it('gives way to the scroll pad only where the pad is shown', () => {
    expect(layoutShowsMoreBelowCue('/monitors/3', true)).toBe(false);
    expect(layoutShowsMoreBelowCue('/all/monitors/p1/3', true)).toBe(false);
    expect(layoutShowsMoreBelowCue('/timeline', true)).toBe(false);
    expect(layoutShowsMoreBelowCue('/server', true)).toBe(true);
  });
});
