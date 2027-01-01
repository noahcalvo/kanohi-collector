# Player data

Accounts, saving, the database, the API, and keeping pages up to date.

## Rules that keep players' things safe

- Draws happen on the server. The browser never sends odds, powers or results, and never learns a result early: a look into a pack shows its masks, and its colors aren't drawn until it opens. A color already promised to one of them (`getPromisedColors`) is never sent to a page either.
- Opening a pack happens in one transaction, under a lock on that player's pack progress.
- Every open can safely be sent twice. The same `client_request_id` returns the same masks, from the saved pulls. A gift opens once per moment, and a friend's pack once.
- **A guest's player id is also their login.** Nothing one player gets about another may hold an id, not even an error. See [friends](friends.md).
- Don't keep anything that has to survive a request in the server's memory.
- Change the database only the way the [README](../../README.md#️-changing-the-database) describes. Previews share the live database, so what you do in one happens to real players.
- Never roll the live site back past [pull request 57](https://github.com/noahcalvo/kanohi-collector/pull/57).
- Characters, story keys, colors and regions this version doesn't know are ignored, never deleted or changed.

## Code

- `app/api/`: thin routes. They check the input, call `lib/`, and answer with `lib/api/routeUtils.ts`.
- `lib/store/gameStore.ts`: the one interface to a player's data. `prismaStore.ts` is Postgres, `memoryStore.ts` is for tests.
- `prisma/schema.prisma`, with one `.sql` file for each change. `scripts/check-database.ts` runs in every build.
- Who's playing: `lib/auth.ts`, `lib/guestIdentity.ts`, `lib/guestCookie.ts`, `middleware.ts`. A guest who signs up: `lib/guestUpgrade.ts`. No player row is ever deleted.
- Eye color is saved on the player, guests included. `PATCH /api/me/eye-color` changes it, and `/api/me` and friends' cards return `eye_color`.
- Where they explore is saved on their pack progress. `PATCH /api/me/exploring` changes it (`lib/exploration/chooseRegion.ts`), and `/api/me` returns `exploration`. The rules are in [packs](packs.md).
- Saved sets are in `SavedSet`, one row for each player and place, from `prisma/add-saved-sets.sql`.
- The page's copy: `app/hooks/useMe.ts`, `useStatus.ts`, `app/lib/savedChanges.ts`. What the next page opens with: `app/lib/heldData.ts`, `app/components/createScreen.tsx`.
- A friend's code waits in a cookie until it can be asked about: `lib/friends/codeCookie.ts`.
- Tests: `store`, `prismaStore`, `savedChanges`, `chooseRegion`, the `guest*` files. The `*.db.test.ts` files are skipped without a throwaway Postgres, and pull requests run them.

## Watch out

- After an action, call `refreshMe` or `refreshStatus`, never `router.refresh()`.
- Each page with player data needs its own `loading.tsx`, never one in `app/` itself, and a `Screen` in its `layout.tsx`.
- Wrap whatever changes player data in `saveChange`.

## Details

- [Keeping pages up to date](../CACHE_STRATEGY.md), with the code to copy for a new action or page
- [Tables](../spec.md#core-data-model-db-tables--key-fields), [API](../spec.md#api-endpoints-rest-style-server-authoritative). The API list is partly a plan: `app/api/` is what exists.
- [Changing the database](../../README.md#️-changing-the-database), [tests with Postgres](../../README.md#-testing)

## Matatu color correction

Run [matatu-light-gray.sql](../../prisma/matatu-light-gray.sql) in the usual database rollout, then repeat it once the old deployment stops writing white Matatus. It needs no schema change. Collection selections, worn copies and saved pack results move to light gray. If both colors were unlocked, they count once. Ownership, levels, protodermis, story entries and gifts stay intact.

If you and Nuju were wearing the two colors at once, Nuju keeps light gray and you keep the Matatu in standard gray, unlocked if necessary. Both copies keep their storage power.
