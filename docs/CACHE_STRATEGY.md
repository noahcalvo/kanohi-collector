# Cache Strategy

Home, Collection, the Chronicle and Friends render on the server for one player, so their HTML is never cached. What can go stale is the browser's copy: Next's router keeps the pages it has shown or prefetched and reuses them on navigation.

## 1. After an action, the page refreshes its own data

Opening a pack or a gift, equipping and changing a colour call `refreshMe` and/or `refreshStatus`. The page stays mounted, with its focus, scroll and open panels.

**Don't call `router.refresh()` for this.** Next discards it if the player navigates before it finishes, and the pages wouldn't show its data: the hooks read server data only when the page mounts.

## 2. Following a link fetches the page's data

- `staleTimes: { dynamic: 0 }` in `next.config.mjs` stops the router reusing the data of a page visited before.
- That setting doesn't cover the first use of a prefetched page, so a prefetch must carry placeholders only. It stops at the first `loading.tsx` below the part of the route both pages share. **Each page with player data needs its own `loading.tsx`, never one in `app/` itself.** That is why Home lives in `app/(home)/`.
- A page prefetched from itself always comes with its data, so `BottomNav` doesn't prefetch the page you are on.
- `staleTimes: { static: 30 days }` keeps those placeholders, so a link shows them at once however long the player has been on a page. Next's own 5 minutes is too short: the nav never leaves the screen, so its links aren't prefetched again, and a tap would wait for the server. Placeholders are part of the build, and after a deploy Next loads the whole page anyway. The same setting would keep a *full* prefetch, so never use `prefetch={true}` for a page with player data.

Data can still be older than a change, for example when the request was sent while the change was being saved. Rule 3 catches that.

## 3. Server data says which change it was requested after

`app/lib/savedChanges.ts` gives each saved change an id and puts it in the `kanohi_last_change` cookie. A page request carries the cookie, and the page passes the id back with its data as `requestedAfter`. If it is the id of the latest change, the request was sent after that change was saved. If not, the data may be old: the hooks report `outdated`, and the page shows its placeholders and fetches, never the old data first. No clocks are compared, and any doubt means a refetch (another tab's change, blocked cookies).

This covers links, prefetches, and back/forward, which reuse the router's copy whatever `staleTimes` says. If a change is saved after the player has moved on, the page now showing refetches.

With no change saved, back and forward show the page at once. Home then fetches the pack status quietly, because the countdown has gone on.

## Adding an action that changes player data

```ts
const before = latestChange();
try {
  await saveChange(() => fetchJson("/api/...", { method: "POST" }));
} catch (err) {
  setError(formatApiErrorMessage(err));
}
if (latestChange() !== before) await refreshMe();
```

`saveChange` also counts a failure that may hide a saved change: a lost connection, a 5xx, or a 400, which the routes answer for any error they don't recognise.

## Adding a page that shows player data

Give it a `loading.tsx`, pass `requestedAfter={cookies().get(LAST_CHANGE_COOKIE)?.value}` along with the data, read the data through `useMe`, `useStatus` or `useFriends`, and show the placeholders while they report `outdated`.
