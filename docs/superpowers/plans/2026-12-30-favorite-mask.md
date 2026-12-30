# Favorite Masks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Owning all twelve Commons and Rares brings the memory "The little shop", which turns into a celebration and lets the player mark one Common and one Rare that then turn up more often with every level of the worn Kaukau and Ruru, from 1 in 6 up to 8 in 10 of their rarity.

**Architecture:** The choice is one added array column beside `waitingLook`, saved under the lock every open takes. A pure step at the end of `pickMasks` turns a duplicate into the favorite. The memory is an eighth key in `MEMORIES` with its own turn and its own scene component, as Naming day has.

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind, Prisma with Postgres, zod, Vitest. Nothing new.

**Spec:** [2026-12-30-favorite-mask-design.md](../specs/2026-12-30-favorite-mask-design.md) and its [mockup](../specs/2026-12-30-favorite-mask/mockup.html). **Approved by Noah on 2026-12-30**, with every line in Appendix A.

## Global Constraints

- **Words:** only lines Noah has approved, word for word. Every line in Appendix A is approved.
- Noah's strength: each level of a worn Kaukau adds 2/3 of the normal chance and each level of a Ruru adds 1/4, halved at half power, up to 80% of the rarity. `share = min(0.8, (1 + lift) / n)`, `chance = lift > 0 ? (share − 1/n) / (1 − 1/n) : 0`, with `n` the masks of that rarity. The rarity odds don't change.
- Favorites are marked with a heart, never a tag. "Not for sale" is only said in the scene. Vahi (`"13"`) can't be picked.
- **A player without favorites draws exactly as before:** the same random numbers in the same order. The snapshots in `tests/draw.test.ts` stay as they are.
- Until the memory has been seen, `/api/me` says `favorites: null` and no screen hints at the feature. The browser never receives a chance.
- Region packs and the starter pack never use favorites. A looked-into pack keeps its masks.
- Nobody loses anything. One column is added and nothing else in the database changes. Never open a `.env`. Never run `prisma db push`, `migrate dev` or `migrate reset` on the live database.
- **The SQL file has to run on the live database before the merge**, by Noah, as the README describes. Previews share that database.
- The game never says who the player is. No exclamation marks (apart from Noah's own title for the full shelf), percentages of completion, countdowns or reminders.
- Tests run in Node on `tests/**/*.test.ts`, with relative imports. The TypeScript target is ES5: `Array.from`, never a spread, on a `Set`, `Map` or string.
- **Full check:** `yarn test`, `npx tsc --noEmit` and `yarn lint` all pass.
- Commits end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## If Noah decides otherwise

Noah approved the plan as it stands on 2026-12-30: two favorites, protodermis passed on, the shop without the 20-hour rest, and these words. The later main memories get other triggers, which aren't part of this plan. This table is only for a later change of mind.

| Decision | Tasks that change |
|---|---|
| One favorite in all | 2 (`Favorites` becomes one id, its rarity decides), 3 (body), 6 (one pick), 7 (the "comes off" line). **1 stays:** the column is a list. |
| Another strength, or a lower cap for Rares | 2: the constants |
| No passing on of protodermis | Drop 8 |
| The memory waits its turn like the others | 4: drop `advanceShop` and the first rule |
| Other words | 4, 6, 7, 8: only the strings |

## Files

| File | What for |
|---|---|
| `prisma/add-favorite-masks.sql`, `prisma/schema.prisma` | The column |
| `lib/favorites.ts` | Pure rules: types, chance, reading and changing a choice |
| `lib/saveFavorites.ts` | Checks and saves a choice under the lock |
| `lib/draw.ts`, `lib/engine.ts` | The draw step, and who passes favorites in |
| `app/api/favorites/route.ts` | The route |
| `lib/story/memories.ts`, `lib/story/memoryTurns.ts`, `lib/story/littleShop.ts` | The memory, its turn, and the scene's words |
| `app/components/FavoriteHeart.tsx`, `Shelf.tsx`, `LittleShop.tsx` | The heart, the two shelves, the scene |
| `app/hooks/useFavorites.ts` | Saves a choice and shows it at once |
| `app/collection/components/FavoriteControl.tsx` | The control in the Collection |

## Review Focus

- **The crab's pack opens the moment the scene ends** (`finishScene` in `HomeClient.tsx` does that): the favorites just kept must count. Task 3.
- **Two tabs, each picking a different rarity:** both are kept. Task 3.
- **A pack opened while a favorite is being saved:** neither undoes the other. Task 1 and 3.
- **The completing pack also brings someone new:** arrivals first, then the shop, the same evening. Task 4.
- **The owner of all twelve who never wears a Ruru or Kaukau:** favorites are kept, draws don't change, and the page says why. Tasks 2 and 7.

---

### Task 1: The column

**Files:** Create `prisma/add-favorite-masks.sql`. Modify `prisma/schema.prisma` (`UserPackProgress`), `lib/store/gameStore.ts`, `prismaStore.ts`, `memoryStore.ts`. Test `tests/store.test.ts`, `tests/prismaStore.test.ts`.

**Produces**, on `GameStore`:

```ts
/** The masks marked as favorites, or none. Read it under the lock. */
getFavoriteMasks: (userId: string, packId: string) => Promise<string[]>;
/** Not part of UserPackProgress, so saving the timer can't undo it. */
saveFavoriteMasks: (userId: string, packId: string, maskIds: string[]) => Promise<void>;
```

- [x] **Step 1: Failing tests** in `tests/store.test.ts`, beside those for `getWaitingLook`:

```ts
it("keeps favorites when the timer is saved", async () => {
  const store = await playerWith([owned("7")]);
  await store.saveFavoriteMasks(PLAYER, PACK, ["7", "1"]);
  await setPacks(store, 3);
  expect(await store.getFavoriteMasks(PLAYER, PACK)).toEqual(["7", "1"]);
});
it("has no favorites at first", async () => {
  expect(await (await playerWith([])).getFavoriteMasks(PLAYER, PACK)).toEqual([]);
});
```

- [x] **Step 2:** `yarn test tests/store.test.ts`. Expected: FAIL, `saveFavoriteMasks is not a function`.
- [x] **Step 3:** Add `favoriteMasks String[] @default([])` under `waitingLook`, commented "One Common and one Rare the player would never sell." The SQL, with the same opening comment as `add-waiting-look.sql`:

```sql
ALTER TABLE "UserPackProgress"
  ADD COLUMN IF NOT EXISTS "favoriteMasks" TEXT[] DEFAULT ARRAY[]::TEXT[];
```

- [x] **Step 4:** Both stores, copying how each does `waitingLook`: in Prisma a `select` of that one column with `?? []`, and an `update` of that one column. Run `npx prisma generate`, which touches no database.
- [x] **Step 5:** Full check passes. Commit `feat: a place for favorite masks`.

### Task 2: The rule and the draw

**Files:** Create `lib/favorites.ts`, `tests/favorites.test.ts`. Modify `lib/constants.ts`, `lib/draw.ts` (`pickMasks`), `docs/spec.md` (new part after "Discovery logic").

**Produces:**

```ts
// lib/constants.ts
/** What a level adds, as a part of the normal chance. By mask. */
export const FAVORITE_STEP: Record<string, number> = { "2": 2 / 3, "11": 1 / 4 };
export const FAVORITE_SHARE_LIMIT = 0.8;
// lib/favorites.ts
export interface Favorites { common: string | null; rare: string | null }
export const NO_FAVORITES: Favorites;
/** What everyone adds together, at half or full power. Unlimited. */
export function favoriteLift(company: CompanyMember[], masks: OwnedMask[]): number;
/** How much of its rarity a favorite is, for someone who owns all of it. */
export function favoriteShare(lift: number, masksInRarity: number): number;
/** The chance that a duplicate becomes the favorite, which gives that share. */
export function favoriteChance(lift: number, masksInRarity: number): number;
export function favoriteOf(favorites: Favorites, rarity: Rarity): string | null; // MYTHIC: null
/** From the saved ids. Skips ids it doesn't know and Mythics. The first of a rarity counts. */
export function readFavorites(ids: string[]): Favorites;
/** Back to ids, Common first, without the nulls. */
export function favoriteIds(favorites: Favorites): string[];
// lib/draw.ts: one more, optional, last parameter
pickMasks(odds, powers, masks, rand, allies?, search?: { favorites: Favorites; lift: number }): Mask[]
```

- [x] **Step 1: Failing tests** in `tests/favorites.test.ts`. Use a copy of `tape` and `pick` from `tests/discovery.test.ts`, with `pick` also taking favorites and a lift:

```ts
// Noah's numbers, for a rarity of six
it.each([[0, 0.1667], [2 / 3, 0.2778], [4 / 3, 0.3889], [2, 0.5], [10 / 3, 0.7222], [1 / 4, 0.2083], [1 / 2, 0.25], [3 / 4, 0.2917], [2.5, 0.5833], [3.8, 0.8], [6, 0.8]])(
  "a lift of %f gives a share of %f", (lift, share) => expect(favoriteShare(lift, 6)).toBeCloseTo(share, 3));
expect(favoriteChance(0, 6)).toBe(0);
expect(favoriteChance(2, 6)).toBeCloseTo(0.4);
expect(favoriteChance(6, 6)).toBeCloseTo(0.76);
// Gali gives her own mask's full power; you give half without Vahi; two wearers add up
expect(favoriteLift([wears("gali", "2", "blue")], [owned("2", { level: 3 })])).toBeCloseTo(2);
expect(favoriteLift([wears("you", "2", "standard")], [owned("2", { level: 3 })])).toBeCloseTo(1);
expect(favoriteLift([wears("tahu", "1", "red")], [owned("1", { level: 5 })])).toBe(0);
expect(readFavorites(["13", "gone", "9", "7", "1"])).toEqual({ common: "9", rare: "1" });
expect(favoriteIds({ common: null, rare: "1" })).toEqual(["1"]);

const MAHIKI = { common: "9", rare: null };
// first mask, the favorite's try. No Discovery, so it asks for nothing in between.
it("turns a duplicate into the favorite", () => expect(pick(COMMONS, 0, [0, YES], MAHIKI, 2)).toEqual(["9"]));
it("leaves it when the chance misses", () => expect(pick(COMMONS, 0, [0, NO], MAHIKI, 2)).toEqual(["7"]));
it("asks nothing when the favorite came anyway", () => expect(pick(COMMONS, 0, [0], { common: "7", rare: null }, 2)).toEqual(["7"]));
it("never replaces a new mask", () => expect(pick(ALL_BUT_ONE, 0, [0.9], MAHIKI, 2)).toEqual(["12"]));
it("rests when nobody searches", () => expect(pick(COMMONS, 0, [0], MAHIKI, 0)).toEqual(["7"]));
it("asks nothing for a rarity without a favorite", () => expect(pick(COMMONS, 0, [0], { common: null, rare: "1" }, 2)).toEqual(["7"]));
```

  And over many draws, all twelve owned, seed `"favorites"`: 60,000 Commons with a lift of 2 give the favorite a share within 0.01 of `0.5`, and with a lift of 6 within 0.01 of `0.8`. With odds `"normal"` over 200,000 draws, Rares stay within 0.003 of `0.05`.
- [x] **Step 2:** `yarn test tests/favorites.test.ts`. Expected: FAIL, no such module.
- [x] **Step 3:** Implement. `favoriteLift` uses `powerShare`, and ignores companions, who only wear their own mask. In `pickMasks` the step comes after `discoveryReroll`, which stays as it is, and before `ownedIds.add`. It looks at `ownedIds`, so a mask found earlier in the pack counts as owned. `n` is the number of candidates of that rarity. Call `rand` only when the drawn mask is owned, its rarity has a favorite, it isn't that favorite, and the chance is above 0. `search` is ignored when `allies` is given.
- [x] **Step 4:** Tests pass, and `yarn test tests/draw.test.ts tests/discovery.test.ts` without any changed snapshot.
- [x] **Step 5:** `docs/spec.md`: the formula, the table of packs and the table of shares from the design. Commit `feat: favorites turn up more often`.

### Task 3: Saving a choice, and using it

**Files:** Create `lib/saveFavorites.ts`, `app/api/favorites/route.ts`, `tests/saveFavorites.test.ts`, `tests/favorites.db.test.ts`. Modify `lib/engine.ts` (`openPackForUser`, `openTimePackForUser`, `openGiftForUser`, `mePayload`), `lib/types.ts` (`MePayload`).

**Consumes:** Tasks 1 and 2.

**Produces:**

```ts
// lib/saveFavorites.ts. A rarity that's left out stays as it is. Null clears it.
export async function saveFavorites(isGuest: boolean, userId: string, change: Partial<Favorites>, store: GameStore = prismaStore): Promise<Favorites>;
// MePayload
favorites: Favorites | null; // Null until the memory has been seen
```

`POST /api/favorites`, body `z.object({ common: z.string().nullable().optional(), rare: z.string().nullable().optional() }).strict()`, answer `{ favorites }`. Its shape and errors follow `app/api/mask/[mask_id]/color/route.ts`.

Until Task 4 the key is only the string `"memory:little-shop"`. Define `LITTLE_SHOP` in `lib/favorites.ts` and import it in Task 4.

- [x] **Step 1: Failing tests** in `tests/saveFavorites.test.ts`. `shopkeeper()` is a `playerWith` all twelve plus Vahi, with `memory:little-shop` added and marked seen:

```ts
expect(await saveFavorites(true, PLAYER, { common: "7" }, store)).toEqual({ common: "7", rare: null });
expect(await saveFavorites(true, PLAYER, { rare: "1" }, store)).toEqual({ common: "7", rare: "1" }); // two tabs
expect(await saveFavorites(true, PLAYER, { common: null }, store)).toEqual({ common: null, rare: "1" });
```

  Refused, with nothing saved: `{ common: "1" }` (a Rare), `{ rare: "13" }` (Vahi), `{ common: "99" }`, a mask not owned, and any choice without the memory's entry. Accepted when the entry exists but isn't seen yet, as during the scene.
- [x] **Step 2: Failing tests for the packs**, in the style of `tests/hiddenColorPacks.test.ts`, with `FAVORITE_STEP: { "11": 100 }, FAVORITE_SHARE_LIMIT: 1` mocked and a Ruru worn:
  - An ordinary pack, one called forward, and the crab's plain and better packs hold only favorites, except new masks and Mythics.
  - The better pack still ends on a Rare or better.
  - A region's pack and the starter pack hold the same masks with and without favorites, seed by seed.
  - A look saved before the choice opens with the masks it showed. Leaving it draws favorites.
  - The favorites count while the memory is saved but not yet seen.
  - `mePayload(...).favorites` is `null` before the memory is seen, then `{ common: "7", rare: "1" }`. Nothing in the JSON contains `chance`.
- [x] **Step 3:** Run both. Expected: FAIL.
- [x] **Step 4:** Implement. `saveFavorites` follows `setMaskColor`: `getOrCreateUser`, `atomically`, `lockUserPackProgress(user.id, DAILY_PACK_ID)`, read, check, save. The three openers read the favorites after taking the lock, and `favoriteLift` from the company and masks they already read, always from `DAILY_PACK_ID`. `mePayload` only reads the column once the memory's `seen_at` is set. An older server leaves the field out, so pages read `me.favorites ?? null`.
- [x] **Step 5:** `tests/favorites.db.test.ts`, on the pattern of `tests/maskColor.db.test.ts`: a choice that overlaps a pack open. Both survive, the pack's masks and the favorite. It's skipped here and runs in the pull request.
- [x] **Step 6:** Full check passes. Commit `feat: choose favorite masks`.

### Task 4: The memory and its turn

**Files:** Modify `lib/story/memories.ts`, `lib/story/memoryTurns.ts`, `lib/engine.ts`, `docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story-memories.md`, `docs/spec.md`. Test `tests/memories.test.ts`, `tests/memoryTurns.test.ts`, `tests/memoryWords.test.ts`, `tests/typedMemories.test.ts`.

**Produces:** `LITTLE_SHOP` as the last entry of `MEMORIES`, and

```ts
/** Saves the shop straight after the pack that completes the twelve. The caller holds the lock. */
export async function advanceShop(userId: string, store: GameStore): Promise<boolean>;
```

- [x] **Step 1:** Copy the approved title and text into `story-memories.md` in the form of the others (`## The little shop`, each paragraph after `> `), and into `MEMORY_TEXT`.
- [x] **Step 2: Failing tests.**
  - Ready with entries `all-commons` and `all-rares`, dated or not. Not with either alone.
  - The pack that completes the twelve saves it, though another memory was seen an hour ago and though the pack also brought an arrival. `scenes` ends with it, after the arrival.
  - The crab's pack that completes the twelve saves it too, and saves no other memory.
  - While another memory is unseen, it waits. The next pack after that one is seen brings it.
  - An owner of all twelve from before gets it with the next pack, or at home after `RESTING_MS`.
  - The next side memory waits `MEMORY_REST_MS` after its `seen_at`.
  - Two packs at once save it once (`withLocks`).
- [x] **Step 3:** Run them. Expected: FAIL.
- [x] **Step 4:** Implement. `advanceShop` adds the key if it's ready, not saved, and no other memory is saved and unseen. All three openers call it after `syncStory` and **before** `advanceMemories`, which then finds a scene waiting and saves nothing. In `nextMemory`, `LITTLE_SHOP` goes before the other ready ones, for visits home.
- [x] **Step 5:** `typedMemories.test.ts` lists every memory. Let it use `MemoryScene` for this one too, as part 1 of the scene is the same.
- [x] **Step 6:** `docs/spec.md`: eight side memories, a row in the table, and its own turn. Full check passes. Commit `feat: remember the little shop`.

### Task 5: Two sounds

**Files:** Modify `app/lib/sound/effects.ts`, `scripts/sounds/page.ts`, `tests/soundEffects.test.ts`, `docs/UI.md` (Sound).

**Produces:** `shelved` (uses `progress`, 0 to 1) and `fullShelf`.

- [x] **Step 1:** Add both to `SOUNDS` and `MUSICAL` in the test, plus: `shelved` at `progress` 0 is lower than at 1. Run it. Expected: FAIL.
- [x] **Step 2:** Add the recipes beside `named`, with these values:
  - `shelved`: one `wood` note at volume 0.62, panned `progress * 0.6 - 0.3`. Its pitch is number `Math.round(progress * 11)` of `[62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81]`.
  - `fullShelf`: `drum` 0.8 at 0 s and 0.45 at 0.45 s. `bowl` 62, 69, 74 at 0 s, volume 0.9, panned -0.3, 0, 0.3. Then 77, 81, 86, 89 from 0.18 s, 0.12 s apart, each a `bowl` (1, 0.9, 0.8, 0.7) with `wood` 0.5, panned -0.35 and 0.35 in turn.
- [x] **Step 3:** Add both to the sounds page. Listen beside `newRare`, `ally` and `mythic`: `fullShelf` must be smaller than `mythic`.
- [x] **Step 4:** Tests pass. Commit `feat: the sound of a full shelf`.

### Task 6: The scene

**Files:** Create `lib/story/littleShop.ts`, `app/components/FavoriteHeart.tsx`, `Shelf.tsx`, `LittleShop.tsx`, `app/hooks/useFavorites.ts`, `tests/littleShop.test.ts`. Modify `app/components/SceneQueue.tsx`, `HomeClient.tsx`, `tailwind.config.ts`, `docs/UI.md`.

**Consumes:** `Favorites`, `POST /api/favorites`, both sounds, `MemoryScene`.

**Produces:**

```ts
// lib/story/littleShop.ts: the words of Appendix A, as SHOP
export function notForSale(names: string[]): string; // "Huna and Hau are not for sale."
export function nowFavorites(names: string[]): string; // "Huna and Hau are your favorite masks now. While …"
// app/components/FavoriteHeart.tsx
<FavoriteHeart empty? className? />   // only a picture. An outline when it's empty.
// app/components/Shelf.tsx
export const SHELF_FULL_MS = 3240; // 500, then 190 for each of 11 more, then 650
<Shelves masks filling calm picked? onPick? />
// app/hooks/useFavorites.ts
useFavorites({ favorites, refreshMe }): { shown: Favorites; save(change: Partial<Favorites>): Promise<boolean>; saving: boolean; error: string | null; clearError(): void }
// app/components/LittleShop.tsx
<LittleShop calm masks view onWear wearing saveFavorites more onDone onSkip />
```

`SceneQueue` gets one optional prop, `shop?: { masks: CollectionMask[]; view: CompanyView; onWear: WearHandler; wearing: Wearing; favorites: ReturnType<typeof useFavorites> }`. Without it (the tutorial) the memory is a plain `<MemoryScene>`.

- [x] **Step 1: Failing tests** with `renderToStaticMarkup`, as in `tests/naming.test.ts`:
  - Part 1's markup equals `MemoryScene`'s for the same key.
  - `Shelves` puts Noble Masks (Commons) on the lower shelf and Great Masks (Rares) on the upper, in catalogue order, in their `equipped_color`, without Vahi.
  - With `onPick`: two groups, "Great Masks" and "Noble Masks", twelve buttons named after their masks, `aria-pressed` right.
  - With `calm`, the markup has no `animate-[set-down`, no `Burst` and no light.
  - `notForSale` and `nowFavorites` match Appendix A for one name and for two.
- [x] **Step 2:** Run it. Expected: FAIL.
- [x] **Step 3:** The heart and the shelves. The heart is drawn in pixels, `#e23b57` with a white edge so that it shows on a red mask, on the top left of the mask. The shape is in the mockup. The mockup is what they should look like. Masks are set down from `translateY(90px) scale(2.6)` in 460 ms with `cubic-bezier(.2,.7,.3,1)`. At `SHELF_FULL_MS` a wave of `translateY(-14px)` runs along both shelves, 420 ms each, 60 ms apart, with a light across the wood (1500 ms) and `<Burst count={60}>` behind. Name the keyframes `set-down`, `shelf-hop` and `shelf-light` in `tailwind.config.ts`.
- [x] **Step 4:** The scene's four parts, in the form of `NamingDay`:
  1. `<MemoryScene>`.
  2. `<ScenePage align="top" settleMs={600}>`. Title at `SHELF_FULL_MS + 100`, line at `+1100`, Continue at `+2300`. `shelved` as each mask lands (260 ms after it starts) with `progress` i / 11, then `fullShelf`. When calm, only `fullShelf`, at 300 ms.
  3. `<SceneFrame align="top">`, focus on the dialog, `useSettled(600)`. The shelves must not move between parts 2 and 3. The main button is `busy` until something is picked, and while saving. `sound.play("named")` once it's saved, never before. An error shows under the buttons and keeps the picks.
  4. `<SceneFrame>`. If nobody wears `"2"` or `"11"`, a `<WearMaskButton>` for each.
- [x] **Step 5:** `HomeClient` passes `shop`. `SceneQueue` picks `<LittleShop>` by key, next to `NAMING_DAY`.
- [x] **Step 6:** `docs/UI.md`: the scene, the heart and the shelves in the shared vocabulary, both sounds.
- [x] **Step 7:** Look at it against the mockup at 375 and 1280 wide, with reduced motion, with the keyboard only, and with a failing request. Full check passes. Commit `feat: choose what isn't for sale`.

#### What tasks 5 and 6 left for the next ones

- `someoneSearches(company)` in `lib/favorites.ts` says whether anyone but a companion wears a Kaukau or a Ruru. Use it for `searching` in task 7.
- `useFavorites` takes `favorites` without null: `me.favorites ?? NO_FAVORITES`. Whether to show anything at all still depends on `me.favorites` itself.
- `<LittleShop>` takes the whole answer of `useFavorites`, not only `save`, as it shows the error and waits while saving. `shop` also has `wearError`, or a mask that couldn't be put on would say nothing.
- A shelf without a pick is left out of what's sent, rather than cleared. So a favorite kept in another tab, or before the page was closed halfway, stays.
- The dialogs of all four parts are named "The little shop", as the design says. The mockup's second one had another name.
- The shadow is on the mask itself, inside what moves. The mockup had it around that, which Safari drops while something animates (see Shadows in `docs/UI.md`).
- Nobody has listened to the two sounds yet. Measured, `fullShelf` is between `newRare` and `mythic`. `yarn sounds:page` builds the page to hear them on.
- The scene was looked at in Chromium only, with the real rules on the memory store. Safari and a real database are left for task 9.
- A fresh worktree may need `yarn install --frozen-lockfile` and `npx prisma generate` before types and tests pass. `yarn lint` finds two configs in a worktree: run `npx eslint --no-eslintrc -c .eslintrc.json --ext .ts,.tsx app lib`.

#### Decided before tasks 7 to 9

Noah sent these with the recommendations unchanged, on 2026-12-30:

- **Task 8 is built.**
- **The two new sounds stay as they are** unless Noah says otherwise. They still have to listen to them.
- **A shelf without a pick leaves an earlier favorite as it is.** It isn't cleared.

### Task 7: The Collection, and what Discovery says

**Files:** Create `app/collection/components/FavoriteControl.tsx`, `tests/favoriteControl.test.ts`. Modify `MaskDetails.tsx`, `MaskStrip.tsx`, `CollectionClient.tsx`, `app/components/MaskThumb.tsx`, `lib/powers.ts` (`powerRows`, `meaningOf`), `PowersSheet.tsx`, its callers, `docs/UI.md`.

**Consumes:** `useFavorites`, `<FavoriteHeart>`, `me.favorites`.

**Produces:** `<FavoriteControl mask favorites searching busy onChange />`, where `favorites` is `Favorites | null` and `searching` is whether anyone wears `"2"` or `"11"`. `<MaskThumb favorite?: boolean>`. `powerRows` gets an optional last argument, `hasFavorites = false`. `formatBuffValue`, `getBuffDescription` and the power's label get a favorites version, used for `DISCOVERY` once the memory has been seen: a mask's value is then `FAVORITE_STEP[id] × level × power`, as "+67% favorites". Their two descriptions change with it, and `lib/staticData.ts` keeps today's for everyone before the memory.

- [x] **Step 1: Failing tests:** nothing at all is rendered for `favorites: null` and for Vahi. The five states in the design's table have exactly the words of Appendix A, and `aria-pressed`. A thumb's label ends in ", a favorite" only for a favorite. Discovery's row in `tests/powers.test.ts` keeps today's words and total without `hasFavorites`. With it, it's called "Favorite masks", its total is `favoriteLift` ("+117%"), and its bar is full at 380%. A Kaukau's card says "+67% favorites" at level 1 and "+333% favorites" at level 5, and a Ruru's "+25% favorites" at level 1.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. The control sits under the rarity and keeps a fixed height, `min-h-[4.5rem]`, so nothing below jumps from mask to mask. Before the memory it takes no room at all. Making a favorite plays `named` once saved, and clearing it is silent. Errors use the page's existing notice. Wherever a character's own sheet shows the power of the mask they wear, it uses the same new words.
- [x] **Step 4:** `docs/UI.md`: the control. `docs/CACHE_STRATEGY.md` needs no change, as the save goes through `saveChange` like a color: check that it does. Full check passes. Commit `feat: change favorites in the Collection`.

### Task 8: A favorite at its highest level passes its protodermis on

*Approved by Noah. Can still be dropped without touching the others.*

**Files:** Modify `lib/draw.ts` (`openMasks`), `lib/types.ts`, `lib/revealCopy.ts`, `app/components/PackRevealCard.tsx`, `PackRevealScene.tsx`, `lib/engine.ts`, `docs/spec.md`. Test `tests/favorites.test.ts`, `tests/revealCopy.test.ts`.

**Produces:** `openMasks({ …, favorites?: Favorites })`, and on `DrawResultItem` `passed_to?: { mask_id: string; name: string }`.

- [x] **Step 1: Failing tests:**
  - Huna is the favorite at level 10 with 40 protodermis. The other Commons are at level 3 and the Rau (`"8"`) at level 2. A Huna comes: the Rau gains 100, the Huna still has 40, `essence_awarded` is 0 and `passed_to` is the Rau.
  - Equal levels: the one with less protodermis, then the lower catalogue number.
  - The gain can raise the other mask's level, and `level:8:5` is then reached in the same pack.
  - Everything of that rarity at its highest level: as today, with no `passed_to`.
  - A favorite below its highest level, and a mask at its highest level that isn't a favorite: as today.
  - The other mask comes later in the same pack: nothing is lost, and its final level is right.
  - The same request sent again: the same masks, without `passed_to`.
  - `revealAnnouncement` ends in " Its protodermis went to your Rau."
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement with the `byId` map in `openMasks`, so that several masks in one pack see each other's gains. The openers that pass favorites to `pickMasks` pass them here too, for a looked-into pack as well.
- [x] **Step 4:** `docs/spec.md`. Full check passes. Commit `feat: a full favorite helps the others`.

### Task 9: Before it goes out

- [x] **Step 1:** Play it from start to end on a **local** Postgres of your own: a player with eleven masks and a saved look holding the twelfth. Open, meet whoever comes, watch the scene, keep one of each, open the crab's pack, change one in the Collection, clear one.
- [x] **Step 2:** The same once more with **Decide later**, and once closing the page in part 3.
- [x] **Step 3:** Open a page from the previous version against the new server: it shows nothing odd, and the scene plays after a reload.
- [x] **Step 4:** Open the pull request, without the story in its title or description, as the repository is public. Tell Noah that `prisma/add-favorite-masks.sql` has to be run first, following the README.

#### Task 9 checks

- Noah confirmed the production SQL before the push. [Pull request 68](https://github.com/noahcalvo/kanohi-collector/pull/68) was opened against `main`.
- Played from eleven masks and a saved look on throwaway Postgres, with guest sign-in stubbed. Chromium covered keeping both favorites, opening the crab's pack, changing and clearing a pick, and deciding later. WebKit covered closing the page while choosing, meeting the arrivals first, and seeing the scene again with no unsaved pick.
- A page built from `main` at `daf39d1` received the new scene without showing it or marking it seen. Reloading played it.
- After **Decide later**, Home still showed Discovery until the next refresh. Home now counts the scene it just finished. Checked **Your powers** before a reload in both engines.
- Applied the SQL twice to a fresh local schema built from main. Prisma found no difference. All 1,641 tests passed, including the database tests. TypeScript, both lint commands and the production build passed.
- The two sounds are unchanged and still await Noah's listen.

---

## Appendix A: The words

**Every line here was approved by Noah on 2026-12-30.** The memory's second line and the full shelf's title are Noah's own.

| Where | Line |
|---|---|
| Memory's title | The little shop |
| Memory | You dream of a little shop in a very large city. |
| | There are things from all over the world on the shelves. Someone has been meaning to put prices on them. |
| | You'd rather keep most of them. |
| Full shelf | Great and Noble Kanohi Collection Complete! |
| | You have every one of them. The shelf is only just long enough. |
| Question | Which ones would you never sell? |
| | Pick one from each shelf. |
| | Huna and Hau are not for sale. / Huna is not for sale. |
| Buttons | Keep these / Keep this one / Decide later |
| Afterwards | The Ruru sees in the dark. The Kaukau breathes underwater. |
| | They used to look for anything new. Now they know what you like. |
| Rule | Huna and Hau are your favorite masks now. While someone wears a Ruru or a Kaukau, you'll find many more of them. |
| | Huna is your favorite mask now. While someone wears a Ruru or a Kaukau, you'll find many more of it. |
| | You can change your favorites in your Collection whenever you like. |
| Nobody searches | Nobody is wearing one yet. |
| | Who wears the Kaukau? / Who wears the Ruru? |
| Collection | Make it a favorite / Favorite mask |
| | It takes the place of your Huna. |
| | You find many more of these. Tap to undo. |
| | Nobody is wearing a Ruru or a Kaukau, so nobody is looking for it. |
| Screen readers, in the strip | , a favorite |
| Kaukau's and Ruru's power | Favorite masks / +67% favorites / Increases chance of finding your favorite masks |
| Their descriptions | Great Mask of Water Breathing, finding more of your favorite masks. |
| | Noble Mask of Night Vision, finding more of your favorite masks. |
| Your powers | Favorite masks / +117% / How much more often your favorites turn up. |
| Pack | Its protodermis went to your Miru. |
