# Cache Strategy

Home and Collection render on the server for one player, so their HTML is never cached. What can go stale is the browser's copy: Next's router keeps the pages it has shown and reuses them on navigation.

Three rules keep a player's data right without reloading the page they are on.

## 1. After an action, the page refreshes its own data

Opening a pack, equipping and changing a colour call `refreshMe` and/or `refreshStatus`. The page stays mounted, with its focus, scroll and open panels.

**Don't call `router.refresh()` for this.** In Next 14.2 it drops the root `app/loading.tsx` boundary (`refresh-reducer.js` doesn't copy `loading` to the new root node), so React rebuilds the whole page and shows its placeholders. It is also discarded if the player navigates before it finishes.

## 2. Links always fetch

`staleTimes: { dynamic: 0 }` in `next.config.mjs` stops the router reusing a visited page when a link is followed. Links still prefetch the placeholders, so a tap responds at once and the data follows. This covers the nav tabs, in-page links and `router.push`/`replace`.

## 3. Back and forward check for saved changes

Back and forward show the router's kept copy whatever `staleTimes` says. `app/lib/savedChanges.ts` counts saved changes. When `useMe` or `useStatus` starts with server data from before the latest change, it reports `outdated`: the page shows its placeholders and fetches, never the old data first. If nothing was saved, the page comes back at once.

It also covers a change that is still being saved while the player moves to another page: that page refetches.

## Adding an action that changes player data

```ts
const markSaved = startSave(); // before the request
await fetchJson("/api/...", { method: "POST" });
markSaved(); // once it is saved
await refreshMe();
```

A page that starts from server data gets it through `useMe` or `useStatus`, and shows its placeholders while they report `outdated`.
