import { useCallback, useEffect, useState } from 'react';

/** What the URL hash shows over the list: nothing, one issue (#issue/<id>), or a new issue (#new). */
export type HashRoute = { kind: 'list' } | { kind: 'issue'; id: string } | { kind: 'new' };

export const issueHref = (id: string) => `#issue/${encodeURIComponent(id)}`;
export const newIssueHref = '#new';

function parse(hash: string): HashRoute {
  if (hash === newIssueHref) {
    return { kind: 'new' };
  }
  const match = /^#issue\/(.+)$/.exec(hash);
  return match ? { kind: 'issue', id: decodeURIComponent(match[1]) } : { kind: 'list' };
}

/**
 * The current hash route. Links change it with plain hrefs, so Back and reload work.
 * `close` adds a history entry without a hash, so Back after closing reopens the issue.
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

  const close = useCallback(() => {
    window.history.pushState(null, '', window.location.pathname + window.location.search);
    setRoute({ kind: 'list' });
  }, []);

  return { route, navigate, close };
}
