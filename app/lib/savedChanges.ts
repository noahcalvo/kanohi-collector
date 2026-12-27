/**
 * Back and forward bring a page back with the server data it first had, however old.
 * Counting saved changes lets the page tell that this data is outdated.
 * See docs/CACHE_STRATEGY.md.
 */

let changes = 0;
// Changes saved by the time a page was last left. A new page's data was requested
// after that, so it holds at least these.
let changesWhenLeft = 0;
let pagesLeft = 0;

/** How many changes each page's server data is known to hold. */
const changesIn = new WeakMap<object, number>();
const shownPages = new Set<() => void>();

/** Call before sending a change. Call the result once the change is saved. */
export function startSave(): () => void {
  const pagesLeftAtStart = pagesLeft;
  return () => {
    changes += 1;
    // The page that sent it refreshes itself, unless it has been left.
    if (pagesLeft !== pagesLeftAtStart) shownPages.forEach((refetch) => refetch());
  };
}

/** Whether server data may miss a change that has been saved since. */
export function isOutdated(serverData: object): boolean {
  return (changesIn.get(serverData) ?? changesWhenLeft) !== changes;
}

/**
 * Call when a page shows server data. Call the result when the page is left.
 * `refetch` runs if a change sent from an earlier page is saved in the meantime.
 */
export function trackPage(serverData: object, refetch: () => void): () => void {
  if (!changesIn.has(serverData)) changesIn.set(serverData, changesWhenLeft);
  shownPages.add(refetch);
  return () => {
    shownPages.delete(refetch);
    changesWhenLeft = changes;
    pagesLeft += 1;
  };
}
