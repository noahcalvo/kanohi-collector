# The Chronicle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Chronicle page tells everything a player has reached, and a crab brings packs to Home for 62 of those moments.

**Architecture:** Step 1 already saves every moment. Each entry's rule now also says its chapter, its gift and how far along the player is. `/api/me` returns the entries the player may see and the gifts that wait, so Home and the Chronicle use the same data and hooks as today. A gift is opened by its entry's key, which is also its idempotency key: asking again always returns the same pack.

**Tech Stack:** Next.js 14, React 18, TypeScript 5.4, Prisma 6 with Postgres, Tailwind 3.4, Vitest 1.6.

**Spec:** [`2026-12-28-toa-turaga-chronicle-design.md`](../specs/2026-12-28-toa-turaga-chronicle-design.md), "How moments are saved" and "Step 2". All new words come from [`story-chronicle.md`](../specs/2026-12-28-toa-turaga-chronicle/story-chronicle.md), word for word.

## Global Constraints

- 93 entries: arrivals 13, favor 18, discoveries 2, colors 12, mastery 48. Gifts: 37 packs, 25 better packs.
- A gift pack has two masks, with the normal odds and the company's powers. In a better pack, one of them is Rare or Mythic for certain.
- Gifts don't use pack storage or the timer, and don't read or change the count toward a guaranteed Rare. Each opens exactly once.
- Existing players receive every gift they've already earned.
- The game doesn't mention Golden Masks or the light until step 3, never says who the player is, never names the crab, and never names someone the player hasn't met on screen.
- A word people may only half remember comes with a picture, a color or a movement that explains it. Movement is slow, plays once as it comes into view, and with reduced motion is a still picture that says the same.
- Nothing nags or expires. No badge, no countdown, no "x of 93". No dark screens. `docs/UI.md` and `docs/CACHE_STRATEGY.md` apply.
- No database change: `StoryEntry.giftOpenedAt` has been there since step 1. No new dependency.
- `tsconfig` targets ES5. Tests are `tests/*.test.ts`, Node only, relative imports. Every task ends with `npx vitest run` and `npx tsc --noEmit` clean, then a commit on this branch. Nothing is pushed until Noah asks.

## Calls made here

- **Each mask gets its own small story**, told in parts as it levels, instead of "Huna reached level 7". That is 62 short texts for Noah to edit, and it's what keeps the page from being a list of achievements.
- **The entries for 6 masks of one Toa and for the light stay hidden** until step 3, though they keep being saved. The page can show 86 of the 93.
- **An entry waits for its scene.** If an arrival hasn't played yet, the Chronicle leaves it out, so it can't spoil it.
- **"Not written yet" shows at most three goals**, the closest one from each chapter, and which of them have a gift. More would be a checklist.
- **No "new" mark is needed.** Every entry comes with either a scene or a pack from the crab.
- **The crab says something different each time**, and the entry's own text waits in the Chronicle.
- **The certain mask in a better pack comes second**, so the pack ends on it.
- **Gifts have no limit of one per second.** Each opens once anyway, and an existing player may open dozens in a row.
- **Home shows one card at a time:** a friend's full power first, then the crab.
- **Better packs look the same as other packs.** The card says what's inside.
- **Each mask acts out its power** next to its entries: the Huna fades until only its shadow is left, the Miru floats up, the Kakama is gone and back. That says which mask it is better than its name does. It's made from the art we have, with movement only.
- **Small pictures explain the rest:** a koli ball, a Rahi, the worn carving, the island seen from above. Only where a line needs one.
- **Each region gets its color and a sign** (ember, wave, leaf, stone, snowflake, crystal) wherever the game says "Ta-Wahi" and so on, which includes Home from step 1.
- **Undated entries go under "In the time before time"**, the words the original story opens with, instead of the design's "Before the Chronicle".

## Review Focus

- The answer to a gift is lost after the server opened it, and `/api/me` no longer lists it: the crab stays, and opening again shows the same two masks (Tasks 5 and 6).
- An existing player opens many gifts quickly, or taps twice: none refused, none doubled, and "Open next" counts down by one (Tasks 5 and 6).
- The database has a key this version doesn't know, from a step 3 preview on the same database or after a rollback: Home, gifts and Chronicle skip it (Task 3).
- The player opens the Chronicle before an arrival has played: nobody they haven't met is named in the entries or the goals (Task 3).
- The server runs in UTC and the player doesn't: an entry from late evening shows the player's day, with no hydration error (Tasks 3 and 7).

## Files

| File | Job |
|---|---|
| `lib/draw.ts` | The one draw behind daily, tutorial and gift packs, moved out of `engine.ts` |
| `lib/story/entries.ts` | Now also chapter, gift and progress of each entry |
| `lib/story/chronicle.ts` | What the page may show, the next goals, the waiting gifts, the days |
| `lib/story/chronicleText.ts` | All words from `story-chronicle.md` |
| `lib/engine.ts`, `lib/packs/service.ts`, `lib/packs/reserve.ts` | Open a gift once |
| `app/api/packs/gift/route.ts` | `POST {key}` |
| `app/lib/crabPacks.ts`, `app/hooks/usePackOpening.ts` | One pack dialog for both kinds of pack |
| `app/components/CrabCard.tsx` | The crab on Home |
| `app/chronicle/` | The page |
| `app/components/MaskAct.tsx`, `RegionSign.tsx`, `lib/story/pictures.ts`, `public/story/` | The pictures behind the words |

Tasks 2, 3 and 5 don't wait for Task 1. Tasks 4, 6, 7 and 8 do.

---

### Task 1: Noah's picks

**Files:** Create `docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/mockups-chronicle.html`, `public/crab/crab.png`.

- [x] Draw three crabs on the heads' 32×32 grid, 256×256 px, in whole 8 px cells: sandy, low, one claw bigger than the other. They're new files; no existing art changes.
- [x] Mock up, with the game's real art at 375 and 1280 px: Home with the crab (first pack, a better pack with 3 more waiting), and two layouts of the Chronicle: one floating card per day, and one unbroken page with the dates in the margin. Show each on day one, in month two, and for an existing player with a long "In the time before time". Show the bar at the bottom with four items.
- [x] Mock up the pictures, moving: the twelve masks acting out their powers, the small pictures next to their lines, and the six region signs on Home.
- [x] **Stop for Noah:** a crab (or their own drawing), a layout, which pictures work, and edits to `story-chronicle.md`. Cut the mockups down to the picks and commit. They're the look for Tasks 6, 7 and 8.

**Picked:** the long page. All pictures stay, and the Kaukau's square now floods before its air rises. Crab A holds the place in `public/crab/crab.png`, as Noah may draw the final one by hand: a transparent 256×256 PNG in 8 px cells, facing the player, saved over that file. It's shown 92 px wide on Home and 20 px next to a goal. No text edits came with the picks, so the text is still a draft.

### Task 2: One draw for every pack

Today the daily pack and the tutorial's pack are two copies of the same loop. This changes nothing a player can see.

**Files:** Create `lib/draw.ts`, `tests/draw.test.ts`. Modify `lib/engine.ts`, `lib/packs/reserve.ts`, `lib/packs/service.ts`, `lib/tutorial/service.ts`, and the import of `getAvailableColors` in `tests/colors.test.ts` and `tests/maskCatalogue.test.ts`.

**Produces:**

```ts
// lib/draw.ts, with the sampling helpers and getAvailableColors
type Odds = "normal" | "rare-or-better" | "common";
drawMasks(store: GameStore, draw: { userId: string; masks: UserMask[]; powers: BuffTotals;
  odds: Odds[]; seed: string; source?: string }): Promise<DrawResultItem[]>
// One mask per entry of `odds`. Saves the masks and their mask_pull events. The caller holds the player's lock.

// lib/packs/reserve.ts
savePulls(tx: Prisma.TransactionClient, packOpenId: string, result: OpenResult): Promise<void> // and pityCounterAfter
```

- [x] Write the test against today's code: an inline snapshot of `mask_id`, `color`, `rarity` and `level_after` for `openPack` with seeds `s0` to `s19` (half with a pity count of 20, half with a company that has discovery and color powers) and `openTutorialCommonsOnlyPack` with `s0` to `s9`. Run `npx vitest run tests/draw.test.ts`; expect a pass, as it records what the old code draws.
- [x] Move the loop into `drawMasks`. The daily pack asks for `["rare-or-better", "normal"]` at the pity threshold and `["normal", "normal"]` otherwise, the tutorial for `["common", "common"]`. `"common"` uses no random number, as today. Use `savePulls` in both services. Run the whole suite; expect the snapshot unchanged.

### Task 3: What each entry knows

**Files:** Modify `lib/story/entries.ts`, `lib/types.ts`, `lib/store/prismaStore.ts`, `lib/store/memoryStore.ts`, `tests/story.test.ts`, `tests/store.test.ts`. Create `lib/story/chronicle.ts`, `tests/chronicle.test.ts`.

**Produces:**

```ts
// lib/types.ts
type GiftKind = "pack" | "better";
interface Gift { key: string; kind: GiftKind }
interface WrittenEntry { key: string; reached_at: string | null } // ISO, or null: before the Chronicle
interface StoryEntry { …; gift_opened_at: Date | null }           // both stores fill it

// lib/story/entries.ts
type Chapter = "arrivals" | "favor" | "discoveries" | "colors" | "mastery";
interface Progress { have: number; need: number }
type StoryMask = OwnedMask & Pick<UserMask, "essence">;
interface Entry { key: string; chapter: Chapter; gift: GiftKind | null; progress(masks: StoryMask[]): Progress }
ENTRIES: readonly Entry[]                       // in today's order; ALL_ENTRIES stays
reachedEntries(masks: StoryMask[]): string[]    // where have >= need

// lib/story/chronicle.ts
writtenEntries(entries: StoryEntry[]): WrittenEntry[]
waitingGifts(entries: StoryEntry[]): Gift[]
interface Goal { key: string; gift: GiftKind | null; progress: Progress }
nextGoals(view: CompanyView<StoryMask>): Goal[]
chronicleDays(written: WrittenEntry[], timeZone: string): { day: string | null; keys: string[] }[]
```

A level's `have` is the level plus the protodermis saved toward the next one, as a fraction capped at 0.99, so it never counts as reached before the level is.

- [ ] Write the tests for entries:

```ts
const count = (test: (e: Entry) => boolean) => ENTRIES.filter(test).length;
expect(count((e) => e.gift === "pack")).toBe(37);
expect(count((e) => e.gift === "better")).toBe(25);
expect(count((e) => e.chapter === "mastery")).toBe(48);
const level7 = ENTRIES.find((e) => e.key === "level:7:7")!;
expect(level7.progress([owned("7", { level: 6, essence: 1500 })])).toEqual({ have: 6.5, need: 7 });
expect(level7.progress([owned("7", { level: 6, essence: 99_999 })]).have).toBeLessThan(7);
```

  Also: arrivals and favor have no gift; `all-rares`, `colors:1` and `level:1:2` give `"better"`. The existing rule tests stay as they are.
- [ ] Write the tests for `writtenEntries`: all 93 reached and seen gives 86, with no `golden:` key and no `light`; an unknown key such as `hidden:old-mask` is left out; an unseen, dated `joined:tahu` or `full:tahu` is left out until seen; with `joined:tahu` and `joined:gali` undated and unseen, `full:tahu` is left out too, while `level:7:5` shows; newest first, entries of one moment in list order, undated last.
- [ ] Write the tests for `waitingGifts`: undated ones first in list order, then the oldest; opened ones, entries without a gift and unknown keys are left out.
- [ ] Write the tests for `nextGoals`: at most one goal per chapter and three in all, closest first, ties in list order. With Tahu and four Turaga met, two red Rares at level 1, five of the six Commons, and Huna at level 6 in four colors, the keys are `["level:7:7", "all-commons", "full:tahu"]`. Never `joined:`, `light` or `golden:`; nobody in `unmet` or missing from the company; no color or level goal for a mask the player doesn't own; only the next level of each mask; `[]` when all is reached.
- [ ] Write the test for `chronicleDays`: `2026-12-28T04:30:00Z` is `"December 27, 2026"` in `America/New_York` and `"December 28, 2026"` in `UTC`; two entries of one day share a group; undated ones are one last group with `day: null`.
- [ ] Run `npx vitest run tests/story.test.ts tests/chronicle.test.ts tests/store.test.ts`; expect failures on the missing names. Implement, using `pendingScenes` and `unmet` to decide what's still secret; expect a pass.

### Task 4: The words

**Files:** Create `lib/story/chronicleText.ts`. Modify `tests/storyText.test.ts`.

**Produces:**

```ts
entryTitle(key: string): string   // "Tahu joined you", "Huna, level 7", "Huna in every color", "All six Rares", "Tahu's full power"
entryText(key: string): string    // arrivals and full power come from text.ts
goalLine(goal: Goal): string      // "Red Rares 2 of 3" (favorLine), "Level 6 now", "4 of 6 colors", "3 of 6 found"
giftFor(key: string): string      // "For your Huna at level 5"
crabLine(opened: number): string  // 0: the first line, once; then lines 2 to 12 in turn
```

- [ ] Write the tests: each of the 86 keys the page can show has a title and a text of its own; the ban on names in `storyText.test.ts` covers every new text; no text of a mask or discovery names one of the twelve friends; `goalLine` rounds 6.5 down to "Level 6 now"; `crabLine(0)` never comes back, `crabLine(12) === crabLine(1)`.
- [ ] Run `npx vitest run tests/storyText.test.ts`; expect failures. Implement; expect a pass. Then compare the module with `story-chronicle.md` in a throwaway script, both ways; expect no difference.

### Task 5: Opening a gift

**Files:** Modify `lib/store/gameStore.ts` and both stores, `lib/constants.ts`, `lib/clientConstants.ts`, `lib/engine.ts`, `lib/packs/service.ts`, `lib/types.ts`, `app/lib/packRequest.ts`, `tests/packRequest.test.ts`, `tests/firstVisit.db.test.ts`. Create `app/api/packs/gift/route.ts`, `tests/gift.test.ts`, `tests/gift.db.test.ts`, `tests/overlap.ts`.

**Consumes:** `drawMasks`, `savePulls`, `ENTRIES`, `writtenEntries`, `waitingGifts`.

**Produces:**

```ts
// GameStore. False if the player doesn't have the entry, or its gift is already open.
markGiftOpened(userId: string, key: string, at: Date): Promise<boolean>
NO_GIFT = "NO_GIFT"                                   // constants.ts, also from clientConstants.ts
openGiftForUser(user: User, key: string, opts?: { seed?: string }, store?: GameStore): Promise<OpenResult>
openGiftPayload(tx, actor: PackActor, args: { key: string; requestId?: string }): Promise<OpenResult>
// MePayload gains
chronicle: WrittenEntry[];
gifts: { waiting: Gift[]; opened: number };
```

`openGiftPayload` claims `clientRequestId: "gift:" + key` with pack id `gift_pack_v1` or `gift_better_pack_v1`, and replays the saved pack if it's taken. The daily route only takes UUIDs, so the two can't collide. Order inside the transaction: user, claim, `syncStory`, player's lock, `markGiftOpened`, draw, `syncStory` with what was drawn, pulls. That's the order daily packs use, so the two can't deadlock.

- [ ] Write the tests in `gift.test.ts`, on the memory store:
  - `level:7:5` opens with no stored pack, and leaves the timer, the stored packs and a pity count of 20 as they were. Over 50 seeds, some of those packs hold no Rare, so pity wasn't used.
  - Over 200 seeds, `level:1:2` always gives a second mask that isn't Common.
  - A company with protodermis power gets more than 100 for a duplicate.
  - A second open, `joined:tahu`, a gift not reached and an unknown key all fail with status 400 and `NO_GIFT`, and change no mask.
  - A gift that lifts Huna to level 6 adds `level:7:6` to the waiting gifts, and one that brings someone new adds their scene.
  - `mePayload` gives an existing player every gift they've earned, `opened` goes up by one per gift, and the payload has no `golden:` key.
- [ ] In `packRequest.test.ts`: a 400 with `NO_GIFT` isn't a lost pack, as with `PACK_NOT_READY`.
- [ ] Move `untilWaiting` and `together` from `firstVisit.db.test.ts` to `tests/overlap.ts`. Write `gift.db.test.ts`, for a guest and for a signed-in player: the same gift twice at once, and again later, gives the same masks, one `PackOpen` and two masks more; two different gifts within one second both open; a gift and a daily pack at once both finish, with one stored pack less. These run in the `Test` job; without Postgres they're skipped here.
- [ ] Run `npx vitest run tests/gift.test.ts tests/packRequest.test.ts`; expect failures. Implement, with the route modeled on `app/api/story/seen/route.ts` and `z.object({ key: z.string().max(64) })`; expect a pass.

### Task 6: The crab on Home

**Files:** Create `app/lib/crabPacks.ts`, `app/components/CrabCard.tsx`, `tests/crab.test.ts`. Modify `app/hooks/usePackOpening.ts`, `app/components/HomeClient.tsx`.

**Produces:**

```ts
/** The crab's packs, next one first. One whose answer was lost comes back first, even if the server calls it open. */
crabPacks(waiting: Gift[], shown: string[], lost: Gift | null): Gift[]
usePackOpening({ …, gifts: Gift[] }) // also returns crabPacks, openCrabPack(), source: "daily" | "crab"
CrabCard({ gift, more, opened, onOpen, busy }: { gift: Gift; more: number; opened: number; onOpen: () => void; busy: boolean })
```

- [ ] Write the tests: `crabPacks` leaves out what was shown since the last refresh, puts a lost one first exactly once, and counts down by one per open. The card has the crab's line, `giftFor`, "Open its pack", "One mask inside is Rare or Mythic." only for a better pack, and "3 more after this one" only when more wait. The crab's picture has an empty `alt`.
- [ ] Run `npx vitest run tests/crab.test.ts`; expect failures. Implement:
  - The hook keeps a lost daily pack and a lost gift apart, so one can't hide the other. Retry and "Open next" open the same kind as the dialog on screen.
  - The card sits where the full power card does, and only while no such card shows. It has no way to dismiss it.
- [ ] Check in the browser at 375 and 1280 px, on an in-memory store with an existing player who has 20 gifts: the count goes down in the dialog and on the card; an arrival from a gift plays after the dialog closes; with the answer blocked, the card stays and the retry shows the same masks; focus returns to the page; reduced motion works; no console errors.

### Task 7: The page

**Files:** Create `app/chronicle/page.tsx`, `layout.tsx`, `loading.tsx`, `app/chronicle/components/ChronicleClient.tsx`, `app/chronicle/components/EntryArt.tsx`, `app/hooks/useTimeZone.ts`, `tests/chroniclePage.test.ts`. Modify `app/components/BottomNav.tsx`, `app/components/CharacterView.tsx`, `app/components/SceneQueue.tsx`, `lib/company/choices.ts`, `lib/story/chronicleText.ts`, `tests/storyText.test.ts`, `tests/companyView.test.ts`.

**Consumes:** `me.chronicle`, `me.collection`, `me.company`, `me.scenes`, `nextGoals`, `chronicleDays`, the texts.

**Produces:**

```ts
isChronicler(view: Pick<CompanyView, "company" | "unmet">): boolean // choices.ts: Nokama is here, and her scene is over
chroniclerLine(scene: Scene): string | null   // "You're the Chronicler now." if Nokama is in the scene
useTimeZone(): string // "UTC" on the server and in the first render, then the player's
```

- [ ] Write the tests: the page shows the intro, up to three goals under "Not written yet", then the days newest first, then "In the time before time"; the intro changes once Nokama has joined; no entries shows the empty line; goals with a gift say so; with nothing left to reach, "Not written yet" is gone; Nokama's scene and the combined one with her say you're the Chronicler, Tahu's doesn't; your card says "Chronicler" only after her scene. Dates are in `<time>` elements.
- [ ] Run `npx vitest run tests/chroniclePage.test.ts tests/storyText.test.ts tests/companyView.test.ts`; expect failures. Implement:
  - The page follows "Adding a page that shows player data" in `docs/CACHE_STRATEGY.md`: its own `loading.tsx`, `requestedAfter`, `useMe`, and placeholders while `outdated`. Nobody signed in goes to `/splash`, as in the Collection.
  - `useTimeZone` uses `useSyncExternalStore`, so the first render matches the server's.
  - Art: a friend in what they wear now; a mask in the color the player picked for it; for discoveries the six masks, small.
  - The bar at the bottom gets "Chronicle" between Collection and Settings, with the `BookOpen` icon on phones.
- [ ] Check in the browser at 320, 375 and 1280 px: day one, month two and an existing player with a long history; the tip over "Collection" still points at it; back and forward; a time zone behind UTC, with an entry after midnight UTC and no hydration error; keyboard and headings in order.

### Task 8: Pictures behind the words

**Files:** Create `lib/story/pictures.ts`, `app/components/MaskAct.tsx`, `app/components/RegionSign.tsx`, `app/hooks/useSeen.ts`, `public/story/*.png`, `tests/pictures.test.ts`. Modify `app/chronicle/components/EntryArt.tsx`, `app/components/Company.tsx`, `app/components/CharacterView.tsx`, `tailwind.config.ts`.

**Produces:**

```ts
// pictures.ts. The names and the entries that have one are Noah's picks from Task 1.
pictureFor(key: string): { src: string; alt: "" } | null
MaskAct({ maskId, color }: { maskId: string; color: string })  // plays once when it comes into view, again on a tap
RegionSign({ region }: { region: string })                     // decorative: the name stays next to it
useSeen(ref: RefObject<Element>): boolean                      // true from the first time half of it shows
```

- [ ] Write the tests: every text with "koli", "Rahi" or "crab" in it has a picture; every file `pictureFor` names exists; each of the twelve masks has its own movement; each of the six regions has its own sign and color; the pictures are hidden from screen readers and no words depend on them.
- [ ] Run `npx vitest run tests/pictures.test.ts`; expect failures. Implement with transforms and opacity only, from the picks; expect a pass.
- [ ] Check in the browser at 375 and 1280 px: nothing moves before it's in view, nothing loops, no layout shift, a long history scrolls smoothly, and with reduced motion each picture still says the same thing.

### Task 9: Docs and the whole branch

**Files:** Modify `docs/spec.md`, `docs/UI.md`, `docs/CACHE_STRATEGY.md`, `README.md`.

- [ ] `docs/spec.md`: a section on the Chronicle and gift packs, `gift_opened_at`, `POST /api/packs/gift`, the new parts of `/api/me`, and the bottom bar as it is now. `docs/UI.md`: the crab, the mask movements, the region signs, and where the Chronicle's words live. `docs/CACHE_STRATEGY.md`: names the Chronicle with Home and Collection. README: the route, and `gift.db.test.ts` with the other two.
- [ ] Run `npx vitest run`, `npx tsc --noEmit`, `npx eslint --no-eslintrc -c .eslintrc.json app lib tests --ext .ts,.tsx` and `yarn build`; expect all clean.
- [ ] Read the diff once for anything that mentions gold, the light or an unmet friend.

**Release:** Noah approves `story-chronicle.md` and the final crab first. Nothing to run in Neon. Previews use the live database, so a gift opened in a preview is opened for real.
