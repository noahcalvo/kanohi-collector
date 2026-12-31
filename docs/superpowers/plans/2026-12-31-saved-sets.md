# Saved Sets Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task, without subagents. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After 30 changes of masks, a shrine on Home keeps three nameless sets of what the whole company wears, and puts one on everybody with one tap.

**Architecture:** One pure function, `companyIn`, says what everyone would wear in a set; the server switches with it and the page says "Wearing now" with it. Saving a changed company moves out of `wearMask` into `saveCompany`, which both ways of changing masks then use, under the lock they already take. The unlock is a story key with its own scene, counted from the `equip` events that already exist.

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind, Prisma with Postgres, zod, Vitest. Nothing new.

**Spec:** [2026-12-31-saved-sets-design.md](../specs/2026-12-31-saved-sets-design.md), **approved by Noah on 2026-12-31** with every line under "Approved words". The approved look is [ShrineDemo.tsx.txt](../specs/2026-12-31-saved-sets/ShrineDemo.tsx.txt), a throwaway with made-up data: take its layout and classes, not its state.

## Global Constraints

- **Words:** only the lines under "Approved words", word for word. Anything else a player can read, screen readers included, has to come from words the game already has, or goes to Noah first.
- Three places. No names and no numbers on them, in accessible names either.
- `SHRINE_AFTER = 30` changes of masks, in `lib/constants.ts`. Every saved `equip` event counts, old ones too.
- Until the scene is over, nothing hints at the feature: no button, no count, and `saved_sets` is `null` in `/api/me`.
- Nobody whose arrival hasn't been shown is in the popup, named, or counted in its powers.
- Nobody loses anything. A switch that would cost stored packs answers 409 with the code `PACK_STORAGE_TRIM_CONFIRM` until confirmed, once, about the end result.
- One table is added and nothing else in the database changes. **The SQL file has to run on the live database before the merge**, by Noah. Previews share that database. Never open a `.env`. Never run `prisma db push`, `migrate dev` or `migrate reset` on the live database.
- Tests run in Node on `tests/**/*.test.ts`, with relative imports. The TypeScript target is ES5: `Array.from` or `split`, never a spread, on a `Set`, `Map` or string.
- Before starting: `yarn prisma generate`. The client in this worktree was older than the schema, which shows as type errors in `lib/friends/`.
- **Full check:** `yarn test`, `npx tsc --noEmit` and `yarn lint` all pass.
- Commits end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Files

| File | What for |
|---|---|
| `lib/company/sets.ts` | Pure rules: reading a set, what everyone would wear in it, whether it's on |
| `lib/company/saveCompany.ts` | Saves a changed company: timer, lost packs, order, Pakari. Taken out of `wear.ts` |
| `lib/company/savedSets.ts` | Saves a set, and switches to one, under the lock |
| `lib/story/shrine.ts` | The story key, the unlock and every word |
| `prisma/add-saved-sets.sql`, `prisma/schema.prisma` | The table |
| `lib/store/*.ts` | `getSavedSets`, `saveSavedSet`, `countEvents` |
| `app/api/company/sets/[place]/route.ts`, `.../wear/route.ts` | The two routes |
| `app/hooks/useSavedSets.ts`, `app/lib/packLoss.ts` | Saving from the page, and the question about packs, shared with `useWear` |
| `app/components/SavedSets.tsx`, `ShrineScene.tsx` | The popup and the scene |

## Review Focus

- **You and a friend trade masks between two sets** (you in the red Hau, then Tahu in it): never two in the same one, even for a moment. Task 3.
- **Someone joins after the set was saved, in the very mask you saved for yourself:** they keep it, you get gray or your old mask, and the set still says "Wearing now". Task 1.
- **A pack is opened, or the same button pressed twice, while a switch is being saved:** both finish, and no pack or mask is lost. Task 3.
- **Save here pressed right after the scene,** before the page's "seen" has reached the server: it's saved. Task 3.
- **A set holds someone this version doesn't know, or can't be read at all:** they're ignored, the place shows as empty if nothing is left, and Home still opens. Task 1.

---

### Task 1: What a set means

**Files:** Create `lib/company/sets.ts`, `tests/sets.test.ts`. Modify `lib/powers.ts`, `lib/constants.ts`, `tests/powers.test.ts`.

**Produces:**
```ts
// lib/constants.ts
export const SAVED_SETS = 3;
export const SHRINE_AFTER = 30;
// lib/company/sets.ts
/** A saved set, or null if it can't be read. Characters this version doesn't know are left out. */
export function readSet(saved: unknown): CompanyMember[] | null;
/** What everyone would wear, for the whole company and in its order. `unknownWorn` is what a newer version's characters have on. */
export function companyIn(set: CompanyMember[], company: CompanyMember[], masks: OwnedMask[], unknownWorn?: Worn[]): CompanyMember[];
/** Wearing it would change nothing. */
export function isWorn(set: CompanyMember[], company: CompanyMember[], masks: OwnedMask[]): boolean;
/** What the popup shows of a set: only who is in it and has been met, in what they'd really wear. */
export function setView<M extends OwnedMask>(set: CompanyMember[], view: CompanyView<M>): CompanyView<M>;
// lib/powers.ts
/** The powers closest to their limits, at most two. */
export function bestPowers(view: CompanyView): PowerRow[];
```

`companyIn`, in this order: a companion always keeps what they have on. A Toa or Turaga takes the saved mask if `wearable` still offers it in that color and nobody in `unknownWorn` has it, and otherwise keeps theirs. Then you: the saved mask, or `null` for the old one, if you still own it and `yourColors` has the color, and otherwise what you have on. If anyone in the result or in `unknownWorn` has that mask in that color, you get `afterHandoff(mask)`.

- [x] **Step 1:** Write `tests/sets.test.ts`, with `owned` from `./fakePlayer`:

```ts
const member = (character: CharacterId, mask_id?: string, color = "standard"): CompanyMember =>
  ({ character, worn: mask_id ? { mask_id, color } : null });
const ALL = [
  owned("1", { unlocked_colors: ["standard", "red"] }),
  owned("4", { unlocked_colors: ["standard", "red", "blue"] }),
];
const SET = [member("you", "4"), member("tahu", "4", "red")];

it("changes everyone in it", () => {
  const now = [member("you"), member("tahu", "1", "red")];
  expect(companyIn(SET, now, ALL)).toEqual(SET);
  expect(isWorn(SET, now, ALL)).toBe(false);
  expect(isWorn(SET, SET, ALL)).toBe(true);
});
it("leaves whoever joined later as they are, and still counts as worn", () => {
  const now = [...SET, member("gali", "4", "blue")];
  expect(companyIn(SET, now, ALL)).toEqual(now);
  expect(isWorn(SET, now, ALL)).toBe(true);
});
it("turns yours gray if someone who joined later has it, or puts your old mask on", () => {
  const set = [member("you", "1", "red")];
  const now = [member("you"), member("tahu", "1", "red")];
  const gray = [member("you", "1"), member("tahu", "1", "red")];
  expect(companyIn(set, now, ALL)).toEqual(gray);
  expect(isWorn(set, gray, ALL)).toBe(true);
  expect(companyIn(set, now, [owned("1", { unlocked_colors: ["red"] })])[0].worn).toBeNull();
});
it("keeps what someone has on if the saved mask can't be worn any more", () => {
  const now = [member("you", "1"), member("tahu", "1", "red")];
  expect(companyIn(SET, now, [ALL[0]])).toEqual(now);
});
it("lets a mask pass between you and a friend", () => {
  const set = [member("you", "4"), member("tahu", "1", "red")];
  const now = [member("you", "1", "red"), member("tahu", "4", "red")];
  expect(companyIn(set, now, ALL)).toEqual(set);
});
it("never changes a companion", () => {
  const now = [member("you"), member("jaller", "1", "yellow")];
  expect(companyIn([member("you"), member("jaller", "4", "yellow")], now, ALL)).toEqual(now);
});
it("doesn't take what a newer version's character has on", () => {
  const now = [member("you"), member("tahu", "1", "red")];
  expect(companyIn(SET, now, ALL, [{ mask_id: "4", color: "red" }])[1]).toEqual(now[1]);
});
it("reads what it knows, and nothing else", () => {
  expect(readSet([...SET, { character: "takanuva", worn: null }])).toEqual(SET);
  for (const bad of [null, {}, "x", [], [{ character: "tahu" }], [{ character: "takanuva", worn: null }]]) {
    expect(readSet(bad)).toBeNull();
  }
});
it("shows only who is in it and has been met", () => {
  const company = [...SET, member("gali", "4", "blue")];
  expect(setView(SET, { company, masks: ALL, unmet: ["tahu"] }).company).toEqual([SET[0]]);
});
```

A set without "you" can't be read either: every real one has you.

- [x] **Step 2:** In `tests/powers.test.ts`, with that file's own helpers: "names the two powers closest to their limits" (a company with three powers at different `filled` gives two rows, fullest first), and "names none for a company without powers" (`[]`).
- [x] **Step 3:** `yarn test tests/sets.test.ts tests/powers.test.ts`. Expected: FAIL, the functions don't exist.
- [x] **Step 4:** Implement. `bestPowers` sorts `powerRows(view).given` by `filled`, and equal ones keep the order they're shown in.
- [x] **Step 5:** Run them again. Expected: PASS. Commit: `Work out what everyone wears in a saved set`.

### Task 2: Somewhere to keep them

**Files:** Create `prisma/add-saved-sets.sql`, `tests/savedSets.db.test.ts`. Modify `prisma/schema.prisma`, `lib/store/gameStore.ts`, `prismaStore.ts`, `memoryStore.ts`, `tests/store.test.ts`.

**Consumes:** `readSet`, `SAVED_SETS`. **Produces**, on `GameStore`:
```ts
/** One for each place, null where nothing readable is saved. */
getSavedSets: (userId: string) => Promise<(CompanyMember[] | null)[]>;
saveSavedSet: (userId: string, place: number, set: CompanyMember[]) => Promise<void>;
countEvents: (userId: string, type: string) => Promise<number>;
```

- [x] **Step 1:** Add to the schema, with `savedSets SavedSet[]` on `User`:

```prisma
// What the whole company wears, kept to put on again. See lib/company/sets.ts.
model SavedSet {
  id     String @id @default(cuid())
  userId String
  place  Int
  worn   Json

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, place])
}
```

- [x] **Step 2:** Write `add-saved-sets.sql` in the style of `add-company-and-story.sql`: `CREATE TABLE IF NOT EXISTS`, `"worn" JSONB NOT NULL`, the same foreign key, and the unique index `SavedSet_userId_place_key`. Its opening comment says that it only adds, and is safe to run again. Then `yarn prisma generate`.
- [x] **Step 3:** Failing tests in `tests/store.test.ts`: a new player has `[null, null, null]`; saving place 1 gives `[null, set, null]`; saving it again replaces it; changing the returned array doesn't change what's saved; `countEvents` counts one player's events of one type.
- [x] **Step 4:** Implement in both stores. Prisma: `upsert` on `userId_place`, and `eventRow.count`. Rows with a place outside 0 to 2 are ignored.
- [x] **Step 5:** `tests/savedSets.db.test.ts`, set up like `favorites.db.test.ts`: what's saved is read back for a guest and a signed-in player, and a row whose `worn` is `{"x": 1}` is read as `null` while `mePayload` still answers. It's skipped without a throwaway Postgres, and pull requests run it.
- [x] **Step 6:** `yarn test tests/store.test.ts tests/savedSets.db.test.ts`. Expected: PASS, the second one skipped here. Commit: `Keep saved sets in the database`.

### Task 3: Saving and switching on the server

**Files:** Create `lib/company/saveCompany.ts`, `lib/company/savedSets.ts`, `app/api/company/sets/[place]/route.ts`, `app/api/company/sets/[place]/wear/route.ts`, `tests/savedSets.test.ts`. Modify `lib/company/wear.ts`, `tests/companyRoutes.test.ts`.

**Consumes:** Tasks 1 and 2. **Produces:**
```ts
// lib/story/shrine.ts, only this for now
export const SHRINE = "shrine:found";
// lib/company/saveCompany.ts. Call it inside atomically, with the lock held.
export async function saveCompany(tx: GameStore, userId: string, args: {
  timer: UserPackProgress | undefined; company: CompanyMember[]; next: CompanyMember[];
  masks: UserMask[]; confirmPackLoss?: boolean;
}): Promise<void>;
// lib/company/savedSets.ts
export async function saveSet(guest: boolean, userId: string, place: number, store?: GameStore): Promise<void>;
export async function wearSet(guest: boolean, userId: string, args: { place: number; confirmPackLoss?: boolean }, store?: GameStore): Promise<CompanyMember[]>;
```

- [x] **Step 1: Move, without changing anything.** `saveCompany` takes over from `wearMask` everything from `if (timer)` to the Pakari entry, with `packLossWarning`. It saves whoever differs between `company` and `next`, in this order: you with `worn: null` if you and someone else both change, then the others, then you. The `equip` event stays in `wearMask`. Run `yarn test tests/wear.test.ts tests/memories.test.ts`: all PASS, with no test changed. Commit: `Save a change of masks in one place`.
- [x] **Step 2:** Failing tests in `tests/savedSets.test.ts`, with a player set up as in `wear.test.ts` and `SHRINE` added through `addStoryEntries`:
  - "saves what everyone wears and puts it back on": save place 0, change you and Tahu with `wearMask`, `wearSet` place 0. The company is as it was.
  - "lets you and Tahu trade the red Hau": one set each way, switched there and back.
  - "asks once before packs are lost, and changes nothing until then": the numbers from the test of the same kind in `wear.test.ts`. The 409 has `extra.code` `PACK_STORAGE_TRIM_CONFIRM`; the company and stored packs are unchanged; with `confirmPackLoss` both change.
  - "doesn't ask about a step in between": with every pack stored, a switch takes the Hau from you and gives Tahu his, so storage ends no lower than it was. No 409, no pack lost.
  - "refuses before the shrine is found": both reject with status 400.
  - "works before the scene is marked as seen": the entry has `seen_at: null`, and `saveSet` resolves.
  - "refuses an empty place": `wearSet` rejects with 400.
  - "isn't counted as a change of masks": `countEvents(PLAYER, "equip")` stays the same after `wearSet`.
  - "finishes twice at once": with `withLocks`, two `wearSet` calls and one `wearMask` through `Promise.all`; no two characters end up in the same mask and color.
- [x] **Step 3:** Run it. Expected: FAIL. Implement both functions: `getOrCreateUser`, `syncStory`, then `atomically`, with `lockUserPackProgress` first. `wearSet` passes `getUnknownWorn` to `companyIn`. Events: `save_set` and `wear_set`, each with `{ place }`. Refusals are thrown as in `wear.ts`, with status 400 and a message for developers ("The shrine hasn't been found.", "Nothing is saved here."): the page has no button that leads to either.
- [x] **Step 4:** Routes, as thin as the `wear` route. `POST /api/company/sets/[place]` saves and answers `{ ok: true }`. `POST /api/company/sets/[place]/wear` takes `{ confirm_pack_trim?: boolean }` and answers `{ company }`. A place other than `"0"`, `"1"` or `"2"` is 400, and no player is 401. Cover those four in `tests/companyRoutes.test.ts`, and that `/api/company/tahu/wear` still answers.
- [x] **Step 5:** `yarn test tests/savedSets.test.ts tests/companyRoutes.test.ts tests/wear.test.ts`. Expected: PASS. Commit: `Save a set and switch to it`.

### Learned in tasks 1 to 3

- **If someone from a newer version has even your gray one,** you get your old mask. The plan didn't say, and without it the switch would fail.
- `isWorn` doesn't know what a newer version's characters have on, as the page isn't told. A set that only they keep you from wearing never says "Wearing now". It costs nothing, so it was left.
- `readSets` turns rows into three places, and `placeFrom` reads the place in an address. Both are in `lib/company/sets.ts`, with `isSame` for comparing two worn masks.
- `saveSet` and `wearSet` look for `SHRINE` in what `syncStory` returns, seen or not.
- `tests/savedSets.db.test.ts` also covers a trade, the same switch sent twice, and a pack opened beside a switch.
- `yarn lint` failed because ESLint also read the main checkout's config. `.eslintrc.json` now says `"root": true`.
- A new worktree can have an old `node_modules`: without `pngjs`, `tsc` fails. `yarn install --frozen-lockfile` fixes it, and then `yarn prisma generate`.
- A throwaway Postgres: `/opt/homebrew/opt/postgresql@17/bin` has `initdb` and `pg_ctl`. Use a data folder in the scratchpad, and a free port: 54329 is taken by another Postgres, which isn't ours to touch. Give `DATABASE_URL` and `TEST_DATABASE_URL` in the command, so `.env` is never used.

### Task 4: Finding the shrine

**Files:** Modify `lib/story/shrine.ts`, `lib/story/scenes.ts`, `lib/company/wear.ts`, `lib/engine.ts`, `lib/types.ts`, `app/lib/sceneOrder.ts`. Create `tests/shrine.test.ts`. Modify `tests/sceneOrder.test.ts`.

**Produces:**
```ts
// lib/story/shrine.ts
/** Saves that you've found it, once you've changed masks often enough. */
export async function findShrine(userId: string, entries: StoryEntry[], store: GameStore): Promise<boolean>;
export const SHRINE_WORDS: { button; title; rests; unsaved; empty; emptyWhenSaved; wear; save; keep; replace; wearing; replaceQuestion; scene };
// lib/types.ts
Scene["kind"] gains "shrine"
MePayload gains saved_sets: (CompanyMember[] | null)[] | null  // null until the scene has been seen
```

- [x] **Step 1:** Failing tests in `tests/shrine.test.ts`: the 29th `wearMask` leaves no `SHRINE` entry and the 30th adds it; 30 older `equip` events and a visit to Home (`mePayload` with `visitsHome: true`) add it, and a second visit adds nothing; `mePayload` without `visitsHome` doesn't; `saved_sets` is `null` before the scene is seen and `[null, null, null]` after `finishScenes(PLAYER, [SHRINE], store)`; the Chronicle never has it; the words equal the "Approved words" (compare the scene's in full).
- [x] **Step 2:** In `tests/sceneOrder.test.ts`: the shrine plays after the ferry and before a memory, and waits for arrivals and a full-power card.
- [x] **Step 3:** Run both. Expected: FAIL. Implement: `findShrine` returns at once if the entry exists, so nobody who has it is counted again. `wearMask` calls it after its `equip` event, inside the transaction. `entriesAtHome` calls it before a memory gets its turn. `pendingScenes` puts the scene between `ferry` and `memories`, and `sceneOrder` lists `"shrine"` between those two.
- [x] **Step 4:** `yarn test tests/shrine.test.ts tests/sceneOrder.test.ts tests/memoryTurns.test.ts tests/ferry.test.ts`. Expected: PASS. Commit: `Find the shrine after thirty changes of masks`.

An older page that's still open ignores a kind of scene it doesn't know, as `sceneOrder` only picks the ones it lists.

**Learned while building:** the plan missed two places that list kinds of scene. `tutorialStory` leaves the shrine for Home, like the ferry. `knownMe` drops a scene whose key isn't in `MOMENTS`, so it knows the shrine by name, and it takes characters it doesn't know out of `saved_sets`.

### Task 5: The popup

**Files:** Create `app/components/SavedSets.tsx`, `app/hooks/useSavedSets.ts`, `app/lib/packLoss.ts`, `tests/savedSetsView.test.ts`. Modify `app/hooks/useWear.ts`.

**Produces:**
```ts
// app/lib/packLoss.ts, taken out of useWear.ts
/** Saves, and asks first if that would cost stored packs. False if the player said no. */
export async function askingAboutPacks(save: (confirmed: boolean) => Promise<void>): Promise<boolean>;
// app/hooks/useSavedSets.ts
export function useSavedSets(args: { refreshMe: () => Promise<void> | void }): {
  save: (place: number) => Promise<boolean>; wear: (place: number) => Promise<boolean>;
  saving: number | null; error: string | null; clearError: () => void };
// app/components/SavedSets.tsx
export function SavedSets(props: { view: CompanyView<CollectionMask>; sets: (CompanyMember[] | null)[];
  state: ReturnType<typeof useSavedSets>; onClose: () => void }): JSX.Element;
/** What's in the sheet, on its own for the tests, as PowerList is. */
export function SetList(props: Omit<Parameters<typeof SavedSets>[0], "onClose">): JSX.Element;
```

- [x] **Step 1:** Move the question out of `useWear`, with its words as they are. `yarn test` for the files that cover it stays green.
- [x] **Step 2:** Failing tests in `tests/savedSetsView.test.ts`, with `renderToStaticMarkup` as in `companyView.test.ts`:
  - a worn set has "Wearing now" and no "Wear these", and no place has "Save here"
  - with something unsaved on, every place has "Save here" and the top line is the unsaved one
  - an empty place has the short line while something is unsaved, and the long one otherwise
  - someone in `unmet` isn't in the markup, in name or in a power
  - every "Wear these" has a different accessible name: "Wear these, " and then your mask as `Company` says it, and the powers. No place has a number.
- [x] **Step 3:** Implement from the demo, with these differences: heads, powers and "Wearing now" come from `setView`, `bestPowers` and `isWorn`. If a set gives no power, its line is your mask, or "Your old mask", in the words Home uses. The picture only repeats the button beside it, so it's `aria-hidden`. The grid is there only while its set is open. While something is saved, the buttons are `busy`, not `disabled`. An error shows in an `<InlineNotice>` in the sheet. When "Replace this set?" comes or goes, focus moves as in `AskFirst`.
- [x] **Step 4:** `useSavedSets` wraps each request in `saveChange`, awaits `refreshMe` before it lets go of `saving`, and refreshes after an error too, as `useWear` does. `wear` plays `sound.play("snap")` once it's saved. Saving a set is silent.
- [x] **Step 5:** `yarn test tests/savedSetsView.test.ts tests/companyView.test.ts`. Expected: PASS. Commit: `Show the saved sets`.

**Decided while building:** a set with nobody but you in it has nothing to open, so it's no button. "Save here" on a full place gets the same accessible name as "Wear these" beside it, and the button that opens a set also says your mask. Once a set is on or saved, its button is gone, so focus moves to "Wearing now".

### Task 6: On Home, and in the documents

**Files:** Create `app/components/ShrineScene.tsx`. Modify `app/components/SceneQueue.tsx`, `HomeClient.tsx`, `tests/shrine.test.ts`, `docs/spec.md`, `docs/UI.md`, `docs/features/home.md`, `company.md`, `story.md`, `player-data.md`.

- [x] **Step 1:** `ShrineScene` is a `<ScenePage>` with the label "The shrine" and the approved text in a `<Passage>`. It has no picture, no title and no sound. The text fades in at 400ms, and Continue at 2800ms. `SceneQueue` plays it for the kind `"shrine"`. Test in `tests/shrine.test.ts` that its markup has the whole text.
- [x] **Step 2:** In `HomeClient`, the button is under `<Company>` and above the guest's card: `variant="secondary"`, centered, `aria-haspopup="dialog"`, opened with `usePopup`. It's there if `currentMe.saved_sets` isn't null or `scenes.over` includes `SHRINE`; in the second case the sets are three times `null` until newer data comes. An older server leaves `saved_sets` out, which counts as null. `refreshMe` for the hook is `refreshAfterWear`, as storage and speed can change. An open popup also sets `covered`, together with a sheet in `<Company>`: neither may clear the other's.
- [x] **Step 3:** Documents: `spec.md` gets the rules under Equip, the table, both routes and the story key. `UI.md` gets `<SavedSets>` in the shared vocabulary, and the silent scene. The four summaries get one line each where they list code, and `company.md` says that `saveCompany` is the only way to save a change of masks.
- [x] **Step 4: Play it,** on a **local** database only, with the new SQL file run on it. Check the host first without printing the address. As a guest with a few masks and 29 `equip` events: change a mask, close the sheet, see the scene, save two sets, switch, reload. Look at 375 and 1024 pixels wide, with the keyboard only, and with reduced motion. Take the test player's rows out afterwards.
- [x] **Step 5:** The full check. Commit: `Open the shrine on Home`.

**Found while playing:** saving a set also marks the scene as seen. If the page's own "seen" never arrived, the scene played again, and the places looked empty after it, so a saved set could have been replaced without asking. Focus after saving in an empty place is remembered in `SetList`, as that place becomes another element. Reduced motion was checked by forcing the page's own rules for it.

## After the last task

Push and open a pull request only if Noah asks. Its description says that `prisma/add-saved-sets.sql` has to run on the live database before the merge.
