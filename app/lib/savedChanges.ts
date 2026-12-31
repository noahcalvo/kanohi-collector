import { wasRejected } from "./fetchJson";

/**
 * Tells a page whether the server data it was given holds every change this tab
 * has saved. Prefetching, back and forward can all bring up older data.
 *
 * Each saved change gets its own id, kept in a cookie. A page request carries the
 * cookie, and the page hands the id back with its data. If that is the id of the
 * latest change, the data was requested after it. No clocks are involved.
 * See docs/CACHE_STRATEGY.md.
 */
export const LAST_CHANGE_COOKIE = "kanohi_last_change";

const tabId = Math.random().toString(36).slice(2);
let changes = 0;
let saving = 0;
const shownPages = new Set<() => void>();

/** The id of the latest change this tab saved, if any since it was loaded. */
export function latestChange(): string | null {
  return changes === 0 ? null : `${tabId}-${changes}`;
}

function writeCookie() {
  const id = latestChange();
  if (id) document.cookie = `${LAST_CHANGE_COOKIE}=${id}; path=/; samesite=lax`;
}

/**
 * Whether server data may miss a change this tab saved. `requestedAfter` is the
 * change id that came with it. If in doubt, for example after a change in another
 * tab, it counts as outdated.
 */
export function isOutdated(requestedAfter: string | undefined): boolean {
  const latest = latestChange();
  return latest !== null && requestedAfter !== latest;
}

/** Whether a change is on its way, so that what this tab has may be about to change. */
export function isSaving(): boolean {
  return saving > 0;
}

/**
 * Sends a change to the player's data and notes that it was saved, or may have been.
 * The page that sends it refreshes itself. Any page opened since is told to refetch.
 */
export async function saveChange<T>(send: () => Promise<T>): Promise<T> {
  const pagesAtStart = new Set(shownPages);
  const noteSaved = () => {
    changes += 1;
    writeCookie();
    shownPages.forEach((refetch) => {
      if (!pagesAtStart.has(refetch)) refetch();
    });
  };

  let result: T;
  saving += 1;
  try {
    result = await send();
  } catch (err) {
    if (!wasRejected(err)) noteSaved();
    throw err;
  } finally {
    saving -= 1;
  }
  noteSaved();
  return result;
}

/** Registers a page's `refetch` while it is showing. Call the result when it is left. */
export function trackPage(refetch: () => void): () => void {
  // Another tab may have put its own id in the cookie.
  writeCookie();
  shownPages.add(refetch);
  return () => {
    shownPages.delete(refetch);
  };
}
