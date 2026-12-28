import { useCallback, useEffect, useState } from 'react';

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

/**
 * The current hash route. Links change it with plain hrefs, so Back and reload work.
 * `close` adds a history entry without a hash, so Back after closing reopens the issue. With
 * replace, it replaces the current entry instead (e.g. when the issue was deleted).
 */
export function useHashRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));

  useEffect(() => {
    const sync = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  /** With replace, the current history entry is replaced (e.g. #new by the created issue). */
  const navigate = useCallback((hash: string, { replace = false } = {}) => {
    if (replace) {
      window.location.replace(hash);
    } else {
      window.location.hash = hash;
    }
  }, []);

  const close = useCallback(({ replace = false } = {}) => {
    const url = window.location.pathname + window.location.search;
    if (replace) {
      window.history.replaceState(null, '', url);
    } else {
      window.history.pushState(null, '', url);
    }
    setRoute({ kind: 'list' });
  }, []);

  return { route, navigate, close };
}
