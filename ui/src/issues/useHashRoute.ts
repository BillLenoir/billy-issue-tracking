import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * What the URL hash shows over the list: nothing, one issue (#issue/<id>), a new issue (#new),
 * or tag management (#tags).
 */
export type HashRoute =
  { kind: 'list' } | { kind: 'issue'; id: string } | { kind: 'new' } | { kind: 'tags' };

export const issueHref = (id: string) => `#issue/${encodeURIComponent(id)}`;
export const newIssueHref = '#new';
export const tagsHref = '#tags';

function parse(hash: string): HashRoute {
  if (hash === newIssueHref) {
    return { kind: 'new' };
  }
  if (hash === tagsHref) {
    return { kind: 'tags' };
  }
  const match = /^#issue\/(.+)$/.exec(hash);
  return match ? { kind: 'issue', id: decodeURIComponent(match[1]) } : { kind: 'list' };
}

const urlOf = (hash: string) => window.location.pathname + window.location.search + hash;

/**
 * The current hash route. Links change it with plain hrefs, so Back and reload work.
 * `close` adds a history entry without a hash, so Back after closing reopens the issue. With
 * replace, it replaces the current entry instead (e.g. when the issue was deleted).
 *
 * While `setDirty(true)` is in effect, everything that would lose the edits asks first:
 * `close`, Back and Forward, any other hash change, and leaving or reloading the page.
 */
export function useHashRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  /** The hash that is shown. The URL can be ahead of it: Back changes the URL before we hear of it. */
  const shownHash = useRef(window.location.hash);
  const dirty = useRef(false);

  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);

  const confirmLeave = useCallback(() => {
    if (dirty.current && !window.confirm('Discard your unsaved changes?')) {
      return false;
    }
    dirty.current = false;
    return true;
  }, []);

  useEffect(() => {
    const sync = () => {
      const { hash } = window.location;
      // One change fires both popstate and hashchange; only the first one counts.
      if (hash === shownHash.current) {
        return;
      }
      if (!confirmLeave()) {
        // Back can't be prevented, so undo it.
        window.history.pushState(null, '', urlOf(shownHash.current));
        return;
      }
      shownHash.current = hash;
      setRoute(parse(hash));
    };
    // The browser asks in its own words.
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty.current) {
        event.preventDefault();
      }
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('beforeunload', warnBeforeUnload);
    };
  }, [confirmLeave]);

  /**
   * The app's own navigation, so it never asks: a form that was just saved still counts as dirty.
   * With replace, the current history entry is replaced (e.g. #new by the created issue).
   */
  const navigate = useCallback((hash: string, { replace = false } = {}) => {
    dirty.current = false;
    if (replace) {
      window.location.replace(hash);
    } else {
      window.location.hash = hash;
    }
  }, []);

  const close = useCallback(
    ({ replace = false } = {}) => {
      if (!confirmLeave()) {
        return;
      }
      if (replace) {
        window.history.replaceState(null, '', urlOf(''));
      } else {
        window.history.pushState(null, '', urlOf(''));
      }
      shownHash.current = '';
      setRoute({ kind: 'list' });
    },
    [confirmLeave],
  );

  return { route, navigate, close, setDirty };
}
