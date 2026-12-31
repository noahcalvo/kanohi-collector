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

With no change saved, back and forward show the page at once. If Home shows the router's copy, it then fetches the pack status quietly, because the countdown has gone on.

## 4. A page opens at once with what this tab already has

Waiting for the server made every tap on the nav feel slow, and React made it worse: once placeholders are up, it can keep them there for 300 ms, even if the data comes sooner.

- `app/lib/heldData.ts` keeps the player's data as this tab last got it, from a page or from a refresh. It's in memory only, and only effects write to it, so the server never holds anyone's.
- `createScreen` (`app/components/createScreen.tsx`) makes a page's `Screen`, which goes around the children of its `layout.tsx`. Next prefetches that together with the placeholders. If there is held data, it shows the page with that.
- `<PageData>` is all that `page.tsx` returns. It brings the server's data into the page that's already open, so a sheet or a picked mask stays. Without held data, as on a full load, it shows the page itself. `page.tsx` imports only the *type* of its data from the page's own code: code used by both a layout and a page ends up in what every page loads.
- **Rule 3 goes for held data too.** It's never used if a change was saved after it was requested, or while one is being saved. Then the placeholders show, as before.
- Home also waits for the server if it has a scene to play, if the tutorial isn't over, or if a pack or a use of Vahi has come due. A scene that comes with the server's data waits for an open sheet to close.
- Friends waits if the address has a friend's code. The first visit always waits, as no other page has that data.
- Signing out clears it, and so do the sign-in pages, the splash page and the tutorial.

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

Give it a `loading.tsx` with its placeholders inside `<WhileLoading>`. Make its `Screen` with `createScreen`, put that in its `layout.tsx`, and return only `<PageData>` from `page.tsx`. Pass `requestedAfter: cookies().get(LAST_CHANGE_COOKIE)?.value` along with the data, read the data through `useMe`, `useStatus` or `useFriends`, and show the placeholders while they report `outdated`.
