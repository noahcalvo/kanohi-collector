# Mata Nui Exploration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task, two to four tasks a session, without subagents. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After the sixth village alliance the player can pick a region, and their stored packs and packs called forward by Vahi then favor that region's two colors, until they pick another or go back to the whole island.

**Architecture:** The regional rules are pure functions in a new `lib/exploration/`, beside `pickMasks` and not inside it, so every draw outside exploration keeps its random numbers. Two added columns on `UserPackProgress` hold the destination and the colors promised to a looked-into pack, both read and written under the lock every open takes. The map is a full-screen dialog over Home that derives everything it shows from data `/api/me` already sends.

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind, Prisma with Postgres, zod, Vitest. Nothing new.

**Spec:** [2026-12-31-mata-nui-exploration-proposal.md](../specs/2026-12-31-mata-nui-exploration-proposal.md). **On 31 December 2026 Noah approved its direction, without promotion and with the 800 limit (gates 0 to 2). Of the wording and art, only W10 and W11 are approved.** This plan covers steps 2 to 4 of its work order. Step 1, the pacing simulation, is separate work (`docs/superpowers/specs/2026-12-31-mata-nui-exploration/pacing.md` and `scripts/simulate-exploration.ts`): read its result before gates 1 and 2, and don't edit those files.

## Global Constraints

**Rules, exact**

- Unlock: all six `ally:*` moments. No full power, companion, account or opened gift is needed.
- Applies only to stored packs (`openPackForUser`) and packs called forward (`openTimePackForUser`) while a region is chosen. The whole island, the starter pack and every gift, a friend's included, keep their rules **and their random numbers in the same order**. The snapshots in `tests/draw.test.ts` don't change.
- Search: a drawn mask that already has the regional color gets one attempt at **50%** to become one that lacks it. Success guarantees the local color. Discovery never changes the 50%.
- Local color on every other slot: `0.5 × (1 + C / 1.5)`, with `C` the company's Color variants bonus as a fraction. Gray (`"standard"`) gets the rest. So 50%, 66.7%, 83.3% and 100% at +0%, +50%, +100% and +150%.
- Promotion, only if gate 1 says yes: `0.5 × 0.05 × (1 + Rarity odds)` once per Common, so 2.5% to 5%, and only when all six local Commons are found and a local Rare is missing.
- A finished village (all twelve finds) adds **100** to the base of 100 for duplicates of its two original masks: `round(200 × (1 + bonus))`. The company bonus stays capped at **+300%**, so 800 at most, or 400 if gate 2 says so. A first copy gives 0.
- A Rare is never demoted and nothing is promoted to Mythic. Vahi stays gold. Pity (`PITY_THRESHOLD = 20`) counts as today.
- Finds are counted with `favor()`, 0 to 6 for each resident. Gray, Vahi and the companions' colors never count.

**From AGENTS.md, binding**

- Nothing hurries the player: no timer, no reminder, no reward for coming back. No visible currency.
- Players never lose anything they have. Traveling changes nothing but the destination.
- The player is "you". Nothing readable gives away who they are, the README included.
- Noah approves every player-facing word and every drawing before it ships, and the code copies approved text word for word. New art is added, never swapped in.
- The browser never receives odds, promised colors or anything about a hidden color.
- The live database is shared with previews. Never open a `.env`. Never run `prisma db push`, `migrate dev` or `migrate reset` on it.

**The code**

- Stored color keys never change. Periwinkle is stored as `perriwinkle`, and Gray as `standard`.
- Tests are `tests/**/*.test.ts`, run in Node, with relative imports. The TypeScript target is ES5: `Array.from`, never a spread, on a `Set`, `Map` or string.
- **Sound:** silent, as the proposal says. The pack and the sixth alliance already have theirs, and map navigation is navigation. Record that in `docs/UI.md` (Task 10).
- **Full check:** `yarn test`, `npx tsc --noEmit` and `yarn lint` all pass. Run it once at the end of a session, and single test files before that.
- Commits end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Decisions for Noah

Gates 0, 1 and 2 were answered on 31 December 2026. Gates 3 and 4 were answered on 1 January 2027. Record each answer here, with its date, before building what it blocks.

- **Gate 0: yes.** The direction, with the 50% search and the color curve.
- **Gate 1: no promotion.** Skip Task 5.
- **Gate 2: 800.** A full favorite can pass its 800 on to another mask, so the limit reaches beyond the pair itself.
- **Gate 4, W10 and W11 only: approved on 31 December 2026.** Copy them word for word.
  - W10: "There's a pack you've already looked into. Open it first, then you can travel."
  - W11: "Become an ally of all six villages first. Then you can explore the island."

- **Gate 3, from the sheet, on 1 January 2027:** A1-a, the island from above. **M-b**, only an outline and a check mark the region chosen now, without the player's head. A2 and A3 as drawn. **P-b**, the map button goes below the village rows. A4-a, small, in the line under the timer. **A5 no:** there are no scenes to linger over, so Task 14 and W14 are dropped.
- **Gate 4, on 1 January 2027:** Noah read the sheet and changed W3, W4, E1 and E2. The other lines stand as drafted there. All of them are under "Approved words", which wins over the sheet.

### Approved words

Copy them exactly. Names and colors in *italics* change with the region. W1 to W13, E1 and E2 are as numbered on the sheet.

| # | Words |
|---|---|
| W1 | Explore Mata Nui |
| W2 | Mata Nui |
| W3 | The whole island / Discover masks of all colors |
| W4 | Discover *periwinkle* Commons, and *blue* Rares. Gray masks can still be found. |
| W5 | Masks you haven't found in these colors turn up more often here. |
| W6 | *Huna* and *Hau* give more protodermis when you find them again here. |
| W7 | Explore *Ga-Wahi* / Back to the whole island |
| W8 | Exploring now |
| W9 | Exploring *Ga-Wahi*. For screen readers: Exploring *Ga-Wahi*. Open the map of Mata Nui |
| W12 | Found in *blue* and *periwinkle* |
| W13 | Tahu: Tahu's board lies ready beside the lava. |
| | Vakama: Vakama's fire burns by the gate, without smoke. |
| | Gali: Gali is holding a wave still in the bay. |
| | Nokama: Nokama's wall stands by the houses. |
| | Lewa: Lewa has hung a swing between the treehouses. |
| | Matau: There's a lookout at the top of Matau's tree. |
| | Pohatu: Pohatu's boulder has rolled to a stop. |
| | Onewa: Onewa's carving stands by the gate. |
| | Kopaka: Two sets of footprints cross the snow, side by side. |
| | Nuju: A star shines over Nuju's tower. |
| | Onua: Onua's tunnel is open. It's wide enough for two. |
| | Whenua: Old things stand on Whenua's shelf. |
| | Any village fully lit: Every light in the village is on. |
| E1 | Missing masks in this region's colors turn up more often. |
| E2 | Missing in *blue* |

**Where E1 shows:** under Color variants in Your powers, only while the player explores a region that isn't finished, as a finished one has nothing missing. Everywhere else "New colors turn up more often." stays.

**E2**, approved on 1 January 2027 ("E2 should just state if the regional color is missing", then "Approve the line"). After an X-ray look:

- While exploring a region, "3 colors to find" isn't shown. A mask they have, but not in the region's color for its rarity, says *Missing in blue*. One they have in that color says nothing.
- A new mask still says only that it's new, and Vahi says nothing about a region's color.
- On the whole island the count stays as it is.
- For screen readers it's lower case inside the sentence: "Miru, level 3, missing in blue."
- It must not give away a promise: it depends only on what the player has found, and reads the same whether or not the look holds a promised color.

Tasks 1, 2, 3 and 6 don't depend on gates 1 to 4. They add dormant code and a column file that isn't run. Task 9 is design work and can be made at any time.

| Gate | Question | Blocks | Recommendation | If the answer is different |
|---|---|---|---|---|
| **0** | Is the proposal's direction right, with the 50% search and the color curve? | Every task but 9. `AGENTS.md` says not to build from a file named `-proposal`. | Yes. When Noah says so, write it at the top of the proposal with the date | The constants of Tasks 2 and 3 |
| **1** | Can a Common be promoted to a missing local Rare? | Task 5 | **No, at first.** The search alone takes the last blue Rare from a median of 151 packs to 14. Promotion halves that again to 7. Adding it later is a gift, and removing it later takes something away. If the simulation shows that packs of Commons feel pointless once a Common side is done, say yes. | Yes: build Task 5. No: skip it, and nothing else changes. |
| **2** | May a duplicate of the finished village's pair reach 800 Protodermis, or stop at 400? | Task 4 | **800.** At 400 a finished village gives a player at +300% nothing, and that is who finishes villages. | One constant, `LOCAL_PAIR_LIMIT`, and one column of one test |
| **3** | The island illustration, the village details and where the map button goes | Tasks 10 to 12, and 14 for the scenes | Decide from the sheet Task 9 makes | Art and layout only |
| **4** | Every player-facing word, in the list below | Task 8 (W10 and W11 only) and Tasks 10 to 12 | Decide from the same sheet, but settle W10 and W11 along with gates 0 to 2, as Task 8 comes before the sheet is needed | Only the strings |

One more thing to know, not a gate: exploring brings the first six-Rare set sooner, and that saves two hidden moments, `golden:<toa>` **and** `light` (`lib/story/entries.ts:67-92`). Nothing shows them yet, but the main story will build on them. Look at the simulation's Golden Mask dates before Task 13.

## What Noah has to approve

Nothing here is wording. The approved lines are under Decisions, and Tasks 10 to 12 copy them.

**Words**

| # | Where | What it has to say |
|---|---|---|
| W1 | Button on Home, visible and for screen readers | Opens the map |
| W2 | Title of the map, also its dialog name | What this is |
| W3 | The whole island, as a choice in the list | Every color can turn up again |
| W4 | A region's card, its effect | Commons and Rares come in these two colors or Gray |
| W5 | The same card | A mask still missing in a color turns up more often there |
| W6 | A finished region's card | Its two masks give more Protodermis when found again here |
| W7 | Confirm a region; go back to the whole island | Two buttons |
| W8 | The region chosen now, in the list, the map and for screen readers | Selected, without relying on color |
| W9 | Beside the pack: the destination, and its button's name | Where the next pack comes from, and that it opens the map |
| W10 | The refusal while a looked-into pack waits (409) | Open that pack first, then travel |
| W11 | The refusal before the sixth alliance (409) | Only an outdated page can see it |
| W12 | Above the row of masks | These were found in this village's colors. No number, no "missing" |
| W13 | A village whose resident has six, and one fully lit, for screen readers | What changed in the picture |
| W14 | **Dropped.** The name of each lingering scene, for screen readers | Task 14, six of them |

Existing words that stay true but say less than they could while exploring: "New colors turn up more often." for Color variants (`lib/powers.ts`, `meaningOf`), and "3 colors to find" in an X-ray look (`lib/lookCopy.ts:37`), which counts colors that can't come in this region. Noah wants both changed while exploring: see E1 and E2 under Decisions. They're part of Task 11.

**Art**

| # | What | Note |
|---|---|---|
| A1 | The map: the island with six regions | New file. `public/story/island.png` (256×256) stays as it is and is the entry button |
| A2 | A lasting detail for each of the twelve residents | Shown at six finds |
| A3 | Each village fully lit | Six, shown when both have six |
| A4 | A small local detail beside the pack for each region | Six. Ga-Wahi: reeds moving by the water. A still for reduced motion |
| A5 | **Dropped.** A scene to linger over in each region | Six, after the playtest. Ga-Wahi: a tap ripples past the reflection of Gali's mask. A still for reduced motion |

## Database and release

**What changes:** two added columns on `UserPackProgress`, in `prisma/add-exploration.sql`. No row is rewritten, nothing is renamed or dropped.

| Column | Holds | Existing rows |
|---|---|---|
| `exploring TEXT` | The region's key, or null for the whole island | null |
| `waitingColors TEXT[] DEFAULT ARRAY[]::TEXT[]` | One entry for each mask of a waiting look, `"3:blue"` if a color is promised and `"3:"` if not | empty, so every existing look is ordinary |

**Why the entries name their mask, and not just true or false.** Old code clears and writes `waitingLook` without knowing the new column. While old and new code both run, a promise can outlive its look and land on the next one. So promises only count if their mask ids match the look exactly, and otherwise every slot is ordinary. Saving the color also means nothing else has to be known to honor it.

**Old code keeps working:** Prisma names the columns it reads and writes, inserts get the defaults, and the raw query in `lockUserPackProgress` lists its columns. A player who explores and then gets an old page or an old deployment draws ordinary packs, and keeps their destination. If old code opens a looked-into pack, a promised color is lost for that one pack, without the player having been told of it. That can only happen while both versions run or after a rollback.

**Tests** use a throwaway Postgres on this computer, set up as the [README](../../../README.md#-testing) says. `tests/overlap.ts` refuses any other host.

**Order**

1. PR 1 has Tasks 1 to 8. Nobody can reach exploration without the map, so it's dormant.
2. CI runs the SQL file on a database made from main's schema and compares the result with `schema.prisma`.
3. **Noah** runs `prisma/add-exploration.sql` on the live database, before merging and before opening PR 1's preview, whose Home can't load without the columns.
4. **Noah** merges PR 1. If the file wasn't run, the production build stops and the old version stays live.
5. PR 2 has Tasks 10 to 12. **Noah** approves words and art first, plays the preview, knowing that it changes the real account used, and merges.
6. There is no PR 3, as Task 14 is dropped. Changes after the playtest get their own pull request.

Rolling back from any of these is safe for saved data. Never roll back past pull request 57.

## The proposal against the code

The numbers I could check hold: the Commons and Rares of each region and their pairs, 3,000 Protodermis to level 5, 10.7%, 15.1%, 77.7%, 7.3625% and 52.25%, and all four rows of the pacing table, recomputed from its formula.

| # | Proposal | Code | Handled |
|---|---|---|---|
| 1 | Zero and maximum Discovery give identical results on the same seed once all six types are known | `discoveryReroll` asks for numbers whenever the mask is owned (`lib/draw.ts:346-354`), so they'd differ | Task 3 skips it when every type of the rarity is owned. Outside exploration it stays, or old sequences would change |
| 2 | A true or false guarantee for each slot | Old code never clears it (`lib/engine.ts:216`, `lib/store/prismaStore.ts:264-269`) | Entries name mask and color, see above. Task 6 |
| 3 | X-ray shows identities and rarities only | It also shows the level and how many colors are left (`lib/packs/look.ts:38-44`) | Left as it is. It doesn't depend on a promise, so it leaks nothing. Task 7 tests that |
| 4 | Apply the identity rules in `pickMasks` | It has one candidate list and serves gifts too (`lib/draw.ts:39-62`) | A separate `pickLocalMasks`, which shares its helpers. Task 3 |
| 5 | A new color rule on the remaining slots | `sampleColor` favors a mask's original color and drops found ones (`lib/draw.ts:303-321`) | A separate `localColor`. `sampleColor` stays. Task 2 |
| 6 | A region is named for its place | `lib/story/milestones.ts:10` says names are display details | Own short keys, `ta` to `onu`. Task 1 |
| 7 | "All six scenes have been seen", checked on the server | Seen is saved without waiting, and a failure is silent (`app/hooks/useScenes.ts:21-26`) | The server asks for the six moments. The page waits for the scenes. Otherwise a lost save refuses a player who can see the map. Tasks 8 and 10 |
| 8 | Existing players qualify | They do: undated alliances get a scene too (`lib/story/scenes.ts:44-47`) | Tested in Task 1 |
| 9 | Six Rares record a hidden Golden Mask | They also record `light` (`lib/story/entries.ts:67-76`) | Told to Noah above |
| 10 | Periwinkle | Stored as `perriwinkle` (`lib/maskColors.ts:29`) | Read from the cast, never typed |
| 11 | "Keep the draw in the missing group" | Could mean keeping the mask or drawing again | The drawn mask is kept, then favorites. A direct draw that becomes the favorite still rolls for color |
| 12 | Favorites with at least two choices | `favoriteChance` gives −Infinity for one (`lib/favorites.ts:72-76`), but a lone candidate is the drawn mask, so it's never asked (`lib/draw.ts:372`) | A test pins it. Task 3 |
| 13 | Favorites beside unseen types | Can't happen: choosing one needs all twelve (`lib/saveFavorites.ts:24`, `lib/story/memories.ts`) | No extra rule. A new type is kept anyway |
| 14 | When the pair bonus is settled, for a look | Not said | At the open, not at the look: "the next eligible pack after completion" |
| 15 | No switch during X-ray | Storage can shrink below one pack while a look waits, so the lock can last until the next pack | Accepted: the map can still be browsed, and W10 says why. Choosing the region already chosen is always fine |
| 16 | A destination this version doesn't know | A newer version could save one | Drawn as the whole island and never overwritten by reading. Tasks 1, 7 and 8 |
| 17 | A guest who signs up | The guest's row is kept (`lib/store/guestUpgradeStore.ts:33-48`), so the destination is too | Nothing to do |
| 18 | A calm small scene in each region from the first visit | The work order adds regional details after the static map | Static map and lit villages first, scenes in Task 14 |
| 19 | The map button near the village rows | `HomePlaceholder` promises that nothing jumps (`app/components/HomePlaceholder.tsx:19`), and can't know who qualifies | The placeholder gives nothing away. Above or below the rows is a question on Task 9's sheet |
| 20 | Replays show saved results | They leave out who a full favorite helped (`lib/packs/replay.ts:20-52`), as `docs/spec.md` says | Unchanged |

## Files

| File | What for |
|---|---|
| `lib/exploration/regions.ts` | The six regions, their keys, colors and pairs, and who may explore |
| `lib/exploration/rules.ts` | Pure: what's missing, the local color, the pair bonus |
| `lib/exploration/pick.ts` | Pure: which masks a pack holds, and which colors are promised |
| `lib/exploration/chooseRegion.ts` | Checks and saves a destination under the lock |
| `lib/exploration/view.ts` | Pure: what the map shows of a region |
| `lib/packs/promises.ts` | Promised colors to and from their column |
| `lib/draw.ts`, `lib/engine.ts` | `openMasks` takes a visit and promises. The two pack flows |
| `lib/store/*`, `prisma/schema.prisma`, `prisma/add-exploration.sql` | The two columns |
| `app/api/me/exploring/route.ts` | The route |
| `app/hooks/useExploring.ts` | Saves a destination and shows it at once |
| `lib/exploration/words.ts` | Every approved word |
| `app/components/IslandButton.tsx`, `IslandMap.tsx`, `RegionCard.tsx`, `Destination.tsx` | The entry, the map, a region, the line beside the pack |

`lib/exploration/rules.ts` and `regions.ts` must not import `lib/draw.ts`, which imports them. `pick.ts` imports `draw.ts`.

## Review Focus

- **A lost answer while exploring:** asking again gives the same masks and colors, even after traveling. Task 7.
- **Old and new code side by side:** a leftover promise never colors another look. Task 6.
- **A pack opened in one tab while another tab travels:** each pack is drawn wholly by one region. Task 8.
- **The sixth alliance comes from the pack that's on screen:** no map until its scene is over. Task 10.
- **Saving a destination fails or is refused:** the page goes back to the region that counts, and says why. Task 10.

## Sessions

| Session | Tasks | Can start | Ends with |
|---|---|---|---|
| A | 1, 2, 3 | Gate 0, or Noah's word to start early | Pure rules that nothing calls |
| B | 4, 5, 6 | 6 as session A. 4 needs gate 2, 5 needs gate 1 | Rules complete, columns and SQL file ready |
| C | 7, 8, 9 | 9 now. 7 and 8 need gate 0, and 8 needs W10 and W11 | PR 1, and the sheet for Noah |
| D | 10, 11, 12 | Gates 3 and 4, and PR 1 merged | PR 2 |
| E | 13 | PR 2 live | Playtest notes |

Each session ends as [docs/HANDOFF.md](../../HANDOFF.md) describes.

---

## Session A: pure rules

### Task 1: Regions and what's missing

**Files:** Create `lib/exploration/regions.ts`, `lib/exploration/rules.ts`, `tests/exploration.test.ts`, `tests/explorers.ts`.

**Interfaces**
- Consumes: `ALLIES`, `allyColor` (`lib/story/milestones.ts`), `wearable` (`lib/company/rules.ts`), `masks` (`lib/staticData.ts`).
- Produces:

```ts
// regions.ts
export type RegionKey = "ta" | "ga" | "le" | "po" | "ko" | "onu";
export interface Region {
  key: RegionKey;
  allies: Allies;                              // name, Toa and Turaga
  colors: Record<"COMMON" | "RARE", string>;
  pair: readonly string[];                     // the Turaga's own mask, then the Toa's
}
export const REGIONS: readonly Region[];       // in the order of ALLIES
export function regionOf(key: string | null | undefined): Region | null; // null for one it doesn't know
export function canExplore(entries: Pick<StoryEntry, "key">[]): boolean; // all six ally:* keys, seen or not

// rules.ts
export interface Missing { COMMON: string[]; RARE: string[] }  // mask ids, in catalogue order
export function missingIn(region: Region, masks: OwnedMask[]): Missing;
export function isFinished(missing: Missing): boolean;

// tests/explorers.ts
/** Every Common and Rare, owned in a region's color, apart from the ids in `without`, which are gray. */
export function villager(key: RegionKey, without?: string[]): UserMask[];
```

- [x] **Step 1: Write the failing tests**

```ts
it("pairs each region with its colors and its two original masks", () => {
  expect(REGIONS.map(({ key, colors, pair }) => [key, colors.COMMON, colors.RARE, ...pair])).toEqual([
    ["ta", "orange", "red", "7", "1"],
    ["ga", "perriwinkle", "blue", "8", "2"],
    ["le", "lime", "green", "9", "3"],
    ["po", "tan", "brown", "10", "4"],
    ["ko", "light gray", "white", "12", "5"],
    ["onu", "dark gray", "black", "11", "6"],
  ]);
});
it("opens with the sixth alliance, not the fifth", () => {
  const keys = ALLIES.map(({ key }) => ({ key }));
  expect(canExplore(keys.slice(0, 5))).toBe(false);
  expect(canExplore(keys)).toBe(true);
});
it("treats a region from a newer version as none", () => {
  expect([regionOf("mangaia"), regionOf(null), regionOf(undefined)]).toEqual([null, null, null]);
});
it("counts a mask as missing until it's found in the region's own color", () => {
  const ga = regionOf("ga")!;
  expect(missingIn(ga, villager("ga", ["3", "8"]))).toEqual({ COMMON: ["8"], RARE: ["3"] });
  expect(isFinished(missingIn(ga, villager("ga")))).toBe(true);
  expect(missingIn(ga, [])).toEqual({ COMMON: ["7", "8", "9", "10", "11", "12"], RARE: ["1", "2", "3", "4", "5", "6"] });
});
it("never takes gray, or the other region's gray, for Ko-Wahi's or Onu-Wahi's", () => {
  const all = (color: string) => ["7", "8", "9", "10", "11", "12"].map((id) => owned(id, { unlocked_colors: [color] }));
  expect(missingIn(regionOf("ko")!, all("standard")).COMMON).toHaveLength(6);
  expect(missingIn(regionOf("ko")!, all("dark gray")).COMMON).toHaveLength(6);
  expect(missingIn(regionOf("onu")!, all("light gray")).COMMON).toHaveLength(6);
});
it("doesn't count Vahi, a companion's color or what anyone wears", () => {
  const extra = [owned("13", { unlocked_colors: ["gold"] }), owned("7", { unlocked_colors: ["blue"], equipped_color: "perriwinkle" })];
  expect(missingIn(regionOf("ga")!, extra).COMMON).toContain("7");
});
```

Add to `tests/milestones.test.ts`: a player whose twelve residents are found before their story was saved gets all six `ally:*` entries from `syncStory`, and `canExplore` is true for them.

- [x] **Step 2:** `yarn test tests/exploration.test.ts`. Expected: FAIL, the modules don't exist.
- [x] **Step 3: Implement.** The keys are a constant map from the six `region` names of `ALLIES`. Colors come from `allyColor` and pairs from `ownMaskId`, never typed again. `missingIn` is every Common or Rare id not in `wearable(turaga or toa, masks)`.
- [x] **Step 4:** Both files pass.
- [x] **Step 5:** Commit: `Add Mata Nui's regions and what's missing in each`.

### Task 2: The local color, and promises in `openMasks`

**Files:** Modify `lib/constants.ts`, `lib/exploration/rules.ts`, `lib/draw.ts:68-149`. Test: `tests/exploration.test.ts`, create `tests/localPacks.test.ts`.

**Interfaces**
- Consumes: `Region` from Task 1.
- Produces:

```ts
// constants.ts
export const LOCAL_COLOR_CHANCE = 0.5;   // without Color variants. All of COLOR_BUFF_CAP makes it certain.

// rules.ts
/** Where a pack is found, and whether that village was finished before it was opened. */
export interface Visit { region: Region; finished: boolean }
export function localColorChance(colorVariants: number): number;
export function localColor(region: Region, rarity: Rarity, colorVariants: number, rand: () => number): string | null; // null for a Mythic, without a number

// draw.ts, two more optional fields for openMasks
visit?: Visit;
promised?: (string | null)[];            // by position in `inside`
```

- [x] **Step 1: Write the failing tests**

```ts
it.each([[0, 1 / 2], [0.5, 2 / 3], [1, 5 / 6], [1.5, 1]])("at +%d the local color has %d", (bonus, chance) => {
  expect(localColorChance(bonus)).toBeCloseTo(chance, 10);
});
it("is certain at the limit, and never more than certain", () => {
  expect(localColorChance(1.5)).toBe(1);
  expect(localColor(ga, "RARE", 1.5, () => 0.999999)).toBe("blue");
});
```

In `tests/localPacks.test.ts`, with `openMasks` and a `rand` that throws when asked once too often:

| Test | Setup | Expect |
|---|---|---|
| rolls between the local color and gray | Miru in Ga-Wahi, no powers, `rand` 0.49 then 0.5 | `blue`, then `standard` |
| does the same when both are already found | Miru owned in blue and gray | the same two colors |
| asks for one number for each color, hidden ones apart | Rau, then Miru | two numbers used |
| gives a promised color without a number | `promised: ["blue"]`, Huna's bonus at 0, `rand` throws | `blue` |
| keeps a promise that was found meanwhile | the same, blue already owned | `blue`, `was_color_new: false`, 100 Protodermis |
| skips a hidden color on a promised slot | Huna in Ga-Wahi, promised `perriwinkle`, Maku's blue possible at chance 1 | `perriwinkle` |
| tries the hidden color first on any other slot | the same without the promise | `blue` |
| lets a hidden color from another region turn up | Hau in Ga-Wahi, Jaller's yellow at chance 1 | `yellow` |
| keeps Vahi gold | Vahi in Ga-Wahi | `gold`, no number |
| changes nothing without a visit | the seeds of `tests/draw.test.ts` | its snapshots, untouched |

- [x] **Step 2:** Run both. Expected: FAIL.
- [x] **Step 3: Implement.** The order in `openMasks` is alliance color, promise, `tryHidden`, `localColor` if there is a visit, `sampleColor`. `LOCAL_COLOR_CHANCE * (1 + C / COLOR_BUFF_CAP)`, at most 1, and `rand() < chance` is the local color.
- [x] **Step 4:** Run both, then `tests/draw.test.ts`, `tests/hiddenColors.test.ts` and `tests/favorites.test.ts`. All pass.
- [x] **Step 5:** Commit: `Draw local colors and keep promised ones`.

**As built:** `tests/drawSequence.test.ts` is extra. It was recorded before `lib/draw.ts` changed, and holds the results and the count of random numbers of 600 packs each of six kinds outside exploration. If it fails, everyone's packs have changed. `tests/tape.ts` came with this task, as its tests need it too. A promise counts without a `visit` as well, for a look kept after going back to the whole island.

### Task 3: Choosing the masks

**Files:** Create `lib/exploration/pick.ts`, `tests/tape.ts`, `tests/localPick.test.ts`. Modify `lib/draw.ts` (export `sampleRarity`, `sampleMask`, `discoveryReroll` and `favoriteInstead`, unchanged), `lib/constants.ts`.

**Interfaces**
- Consumes: Tasks 1 and 2, `Odds` and `Search` from `lib/draw.ts`.
- Produces:

```ts
// constants.ts
export const LOCAL_SEARCH_CHANCE = 0.5;

// pick.ts
export interface Found { mask: Mask; promised: string | null }
export function pickLocalMasks(
  odds: Odds[], powers: BuffTotals, masks: UserMask[], rand: () => number, region: Region, search?: Search,
): Found[];
```

The order of the steps isn't settled by the tests alone, so here it is for one slot. `missing` is read once from `masks` and is the same for both slots. `owned` grows with the first slot, as in `pickMasks`.

```
rarity  = sampleRarity(odds, powers.rarity_odds)
all     = every mask of that rarity
drawn   = sampleMask(all, owned)
if some of `all` isn't owned: drawn = discoveryReroll(all, powers.discovery, drawn, owned)
if Mythic, or nothing of the rarity is missing: group = all, promised = null
else if drawn is missing:                       group = missing, promised = null
else if rand() < LOCAL_SEARCH_CHANCE:           drawn = sampleMask(missing, owned), group = missing, promised = the local color
else:                                           group = the others, promised = null
result  = favoriteInstead(group, drawn, owned, search)
```

- [x] **Step 1: Write the failing tests.** `tests/tape.ts` exports `tape(...values)` as in `tests/favorites.test.ts:35-43`, which keeps its own. `run(tape, …)` below also checks that every number was used. In this table all six Rares are owned, Ga-Wahi is chosen and only the listed ones lack blue. 0.03 is a Rare. Among six owned masks 0.1 is Hau, 0.25 Kaukau and 0.45 Miru.

| Test | Lacks blue | Numbers | Expect |
|---|---|---|---|
| a repeat becomes the missing one | Miru | 0.03, 0.25, 0.49, 0.5 | Miru, `blue` |
| a failed search keeps the repeat | Miru | 0.03, 0.25, 0.5 | Kaukau, null |
| a direct draw isn't promised | Miru | 0.03, 0.45 | Miru, null |
| a finished rarity isn't searched | none | 0.03, 0.25 | Kaukau, null |
| both slots can find the same one | Miru | 0.03, 0.25, 0.4, 0.5, 0.03, 0.1, 0.4, 0.5 | Miru `blue`, twice |
| a favorite among the repeats wins | Miru, favorite Kaukau, lift 3.8 | 0.03, 0.1, 0.9, 0 | Kaukau, null |
| a favorite never replaces a find outside its group | the same | 0.03, 0.1, 0.4, 0.5 | Miru, `blue` |
| a favorite among several missing wins | Miru and Akaku, favorite Akaku, lift 3.8 | 0.03, 0.1, 0.4, 0.1, 0 | Akaku, `blue` |
| a lone missing favorite asks for nothing more | Miru, favorite Miru, lift 3.8 | 0.03, 0.1, 0.4, 0.5 | Miru, `blue` |
| a finished rarity has its usual favorite | none, favorite Kaukau, lift 3.8 | 0.03, 0.1, 0.75 | Kaukau, null (76% of repeats, so 80% in all) |
| no wearer, no weight | none, favorite Kaukau, lift 0 | 0.03, 0.1 | Hau, null |
| Vahi stays Vahi | Miru, Vahi owned, Discovery 0.5 | 0.004, 0.5 | Vahi, null |

And these:

```ts
// The proposal's own test: Discovery makes no difference once all six are known.
it.each([
  ["blue Miru missing", ["3"], undefined],
  ["blue Miru missing and only a Common favorite", ["3"], { favorites: { common: "8", rare: null }, lift: 3.8 }],
  ["all six found", [], undefined],
])("draws the same Rares with no and full Discovery: %s", (_, without, search) => {
  const draw = (discovery: number, seed: string) =>
    pickLocalMasks(["rare"], { ...noBuffs(), discovery }, villager("ga", without), seededRandom(seed), ga, search);
  for (let i = 0; i < 500; i += 1) expect(draw(0.5, `s${i}`)).toEqual(draw(0, `s${i}`));
});
it("still rerolls while a type has never been seen, and keeps a new one", () => {
  // No Miru at all. 0.05 draws Hau, Discovery hits, and Miru is found: a direct draw.
  const masks = villager("ga").filter((m) => m.mask_id !== "3");
  const { rand, left } = tape(0.03, 0.05, 0.4, 0.5);
  expect(pickLocalMasks(["normal"], { ...noBuffs(), discovery: 0.5 }, masks, rand, ga)).toMatchObject([{ mask: { mask_id: "3" }, promised: null }]);
  expect(left).toEqual([]);
});
```

Also: with a missing Common and a missing Rare, a Common only becomes a Common, and `["rare-or-better", "normal"]` always starts with a Rare or Vahi over 500 seeds. Share check over 60,000 seeds of `["rare"]` with only Miru missing: Miru 58.3% (1/6 + 5/6 × 1/2), within 1 point, and 41.7% promised.

- [x] **Step 2:** `yarn test tests/localPick.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implement as above. No recursion and no second Discovery.
- [x] **Step 4:** It passes, and so do `tests/draw.test.ts`, `tests/discovery.test.ts` and `tests/favorites.test.ts`, unchanged. Then the full check.
- [x] **Step 5:** Commit: `Choose masks for a region`.

---

## Session B: the two open rules, and saving

### Task 4: More Protodermis for a finished village's pair (gate 2)

**Files:** Modify `lib/constants.ts`, `lib/exploration/rules.ts`, `lib/draw.ts`, at `const worth` in `openMasks`. Test: `tests/localPacks.test.ts`.

**Interfaces**
- Consumes: `Visit`.
- Produces: `LOCAL_PAIR_BASE = 200` and `LOCAL_PAIR_LIMIT = 800` in `lib/constants.ts`, and `localWorth(maskId: string, bonus: number, visit?: Visit): number | null`, null if the usual amount counts.

- [x] **Step 1: Write the failing tests**

```ts
// If Noah keeps a hard limit of 400: the last two rows become 400, and LOCAL_PAIR_LIMIT too.
it.each([[0, 200], [0.5, 300], [1, 400], [2, 600], [3, 800]])("gives the pair %d → %d", (bonus, worth) => {
  expect(localWorth("2", bonus, { region: ga, finished: true })).toBe(worth);
  expect(localWorth("8", bonus, { region: ga, finished: true })).toBe(worth);
});
it("is only for a finished village's own two", () => {
  expect(localWorth("2", 1, { region: ga, finished: false })).toBeNull();
  expect(localWorth("3", 1, { region: ga, finished: true })).toBeNull();
  expect(localWorth("2", 1)).toBeNull();
});
```

With `openMasks`, visiting a finished Ga-Wahi:

| Test | Expect |
|---|---|
| two Kaukau in one pack | 200 each, in any color, gray included |
| a first copy | 0 |
| Kaukau and Hau at +300% | 800 and 400 |
| Kaukau at level 5, favorite, Miru the neediest, no bonus | Kaukau `essence_awarded` 0, Miru gains 200 once |
| Hau at level 5, favorite, Kaukau the neediest | Kaukau gains 100: the receiver adds nothing of its own |
| `finished: false` with the pack that completes the village | 100 for both slots |
| half-power Miru and Rau together at +127.49999999999999% | 455, rounded once |

- [x] **Step 2:** FAIL, then **Step 3:** implement: `Math.min(Math.round(LOCAL_PAIR_BASE * (1 + bonus) + 1e-9), LOCAL_PAIR_LIMIT)`, and `worth` in `openMasks` uses it when it isn't null. **Step 4:** PASS, with `tests/draw.test.ts` and `tests/favorites.test.ts` unchanged.
- [x] **Step 5:** Commit: `Give a finished village's masks more protodermis`.

**As built:** nothing sets `visit.finished` yet. Task 7 works it out from the masks as they were before the first slot. `docs/spec.md` gets the rule with Task 7 too, when it first reaches a player.

### Task 5: Promotion (gate 1, only if Noah says yes)

**Noah said no on 31 December 2026: skip this task.** Write the answer and its date in the gate table either way.

**Files:** Modify `lib/constants.ts`, `lib/exploration/pick.ts`. Test: `tests/localPick.test.ts`.

**Interfaces:** Produces `PROMOTION_SHARE = 0.5` (of the current chance of a Rare). `pickLocalMasks` keeps its signature.

- [ ] **Step 1: Write the failing tests.** Everything is owned. 0.5 is a Common.

| Test | Missing in Ga-Wahi | Rarity odds | Numbers | Expect |
|---|---|---|---|---|
| promotes a Common at 2.5% | Miru | 0 | 0.5, 0.024, 0.5 | Miru, `blue` |
| a miss stays Common | Miru | 0 | 0.5, 0.025, 0.1 | Huna, null |
| 5% at the limit | Miru | 1 | 0.5, 0.049, 0.5 | Miru, `blue` |
| not while a Common is missing | Rau and Miru | 0 | 0.5, 0.1, 0.9 | Huna, null. No number for a promotion |
| not once all twelve are found | none | 0 | 0.5, 0.1 | Huna, null |
| favorites decide among several | Miru and Akaku, favorite Akaku, lift 3.8 | 0 | 0.5, 0.01, 0.1, 0 | Akaku, `blue` |
| never touches the certain Rare | Miru, `["rare-or-better", "normal"]` | 0 | 0.5, 0.45, 0.5, 0.01, 0.5 | Miru null, then Miru `blue` |

Two owned masks weigh the same, so 0.1 is the first of the two missing. In the last row 0.5 is a Rare, as only a Rare or a Mythic is possible. Share check over 200,000 slots with only Miru missing: 7.36% are Rares, within 0.2 points.

In `tests/localEngine.test.ts` (Task 7 creates it, so add this one there): a pack whose only Rare was promoted resets pity to 0.

- [ ] **Step 2:** FAIL. **Step 3:** after `sampleRarity`: if it's a Common, no Common and some Rare is missing, and `rand() < PROMOTION_SHARE * RARITY_BASE_PROBS.RARE * (1 + powers.rarity_odds)`, the slot is a successful search among the missing Rares. **Step 4:** PASS. **Step 5:** Commit: `Let a Common become a missing local Rare`.

### Task 6: Save the destination and the promises

**Files:** Create `prisma/add-exploration.sql`, `lib/packs/promises.ts`, `tests/promises.test.ts`. Modify `prisma/schema.prisma:104-121`, `lib/store/gameStore.ts`, `prismaStore.ts`, `memoryStore.ts`, `docs/spec.md` (`user_pack_progress`), `docs/features/player-data.md`. Test: `tests/store.test.ts`, `tests/prismaStore.test.ts`.

**Interfaces**
- Produces:

```ts
// promises.ts
export function savedPromises(maskIds: string[], promised: (string | null)[]): string[];       // ["3:blue", "7:"]
export function readPromises(maskIds: string[], saved: string[]): (string | null)[];           // all null unless every id matches, in order

// GameStore. Neither is part of UserPackProgress, so saving the timer can't undo them.
/** Read it under the lock. The key as it was saved, even one this version doesn't know. */
getExploring: (userId: string, packId: string) => Promise<string | null>;
saveExploring: (userId: string, packId: string, region: string | null) => Promise<void>;
/** Colors promised to the waiting look, one for each of its masks. Never sent to a page. */
getPromisedColors: (userId: string, packId: string) => Promise<(string | null)[]>;
saveWaitingLook: (userId: string, packId: string, maskIds: string[], promised?: (string | null)[]) => Promise<void>;
```

- [x] **Step 1: Write the failing tests**

```ts
it("keeps each color with its mask", () => {
  expect(savedPromises(["3", "7"], ["blue", null])).toEqual(["3:blue", "7:"]);
  expect(readPromises(["3", "7"], ["3:blue", "7:"])).toEqual(["blue", null]);
  expect(readPromises(["3", "3"], ["3:", "3:light gray"])).toEqual([null, "light gray"]);
});
it("promises nothing to a look from before, or to another look", () => {
  expect(readPromises(["3", "7"], [])).toEqual([null, null]);
  expect(readPromises(["3", "8"], ["3:blue", "7:"])).toEqual([null, null]);
  expect(readPromises(["7", "3"], ["3:blue", "7:"])).toEqual([null, null]);
});
```

`tests/store.test.ts`: nobody explores at first; a destination and promises belong to that player only and survive `upsertUserPackProgress` with older data; `saveWaitingLook(…, [])` and a look saved without promises both clear the earlier ones.

`tests/prismaStore.test.ts`, as "favorite masks" does it: `saveExploring` writes only `exploring`; `saveWaitingLook` writes `waitingLook` and `waitingColors` in one update; a row with `waitingColors: null` or left from another look reads as all null.

- [x] **Step 2:** `yarn test tests/promises.test.ts tests/store.test.ts tests/prismaStore.test.ts`. Expected: FAIL.
- [x] **Step 3: The columns.** In `UserPackProgress`:

```prisma
  // Where the player explores, see lib/exploration/regions.ts. Null: the whole island.
  exploring      String?
  // The colors promised to waitingLook's masks, see lib/packs/promises.ts.
  waitingColors  String[] @default([])
```

```sql
-- Adds where a player explores, and the colors promised to a pack they have looked into.
-- It only adds columns, so the site keeps working before and after it runs.
-- Safe to run multiple times.

ALTER TABLE "UserPackProgress"
  ADD COLUMN IF NOT EXISTS "exploring" TEXT,
  ADD COLUMN IF NOT EXISTS "waitingColors" TEXT[] DEFAULT ARRAY[]::TEXT[];
```

Then `npx prisma generate`, and implement the four store methods in both stores.

- [x] **Step 4:** The three files pass. On a throwaway database made from **main's** schema, with one player who has a waiting look: run the file twice, then `npx prisma migrate diff --from-url "$TEST_DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --exit-code` says there is no difference, and that row still has its look, `exploring` null and `waitingColors` empty.
- [x] **Step 5:** Add both columns to `user_pack_progress` in `docs/spec.md`, and to `docs/features/player-data.md` that a look's promised colors are never sent to a page and that a region this version doesn't know is ignored, never changed. Full check.
- [x] **Step 6:** Commit: `Save where a player explores and what a look promised`.

**As built:** a look saved without `promised` empties `waitingColors`, and `getPromisedColors` is `[]` when no look waits. Main's own code and database tests were also run on a database that already had the two columns, and passed.

---

## Session C: the packs, the API, and the sheet for Noah

### Task 7: The two pack flows

**Files:** Modify `lib/engine.ts:159-260` and `314-368`, `docs/spec.md`, `docs/features/packs.md`. Create `tests/localEngine.test.ts`, `tests/exploration.db.test.ts`.

**Interfaces**
- Consumes: `regionOf`, `missingIn`, `isFinished`, `pickLocalMasks`, `getExploring`, `getPromisedColors`, and `visit` and `promised` of `openMasks`.
- Produces: no new exports. The `pack_open` event of a visit gets `exploring: <key>`, as nothing else would remember it for the playtest.

- [x] **Step 1: Write the failing tests** in `tests/localEngine.test.ts`, on the memory store with `playerWith(villager(…))`. `saveExploring` is set straight on the store. Each row runs for both flows unless it says otherwise.

| Test | Expect |
|---|---|
| 300 seeds in Ga-Wahi | Every Common is periwinkle or gray, every Rare blue or gray, Vahi gold, apart from hidden finds |
| back to the whole island | The same seeds as a player who never explored: equal results |
| a region this version doesn't know | The same as the whole island, and the saved key stays |
| the starter pack, a crab's pack, a better one, a region's and a friend's, while exploring | Equal to the same seeds without a destination |
| the pack that completes Ga-Wahi, with a Kaukau in it | 100, and 200 from the next pack |
| completed by a gift between a look and its opening | 200: settled at the open |
| pity at 20 | One Rare or better, and pity 0 |
| a look (stored packs only) | The answer has exactly the fields it has today, and holds no color and no `promised`. The store has the promise |
| keep, with promised `blue` and blue Miru since found in a gift | Blue again, `was_color_new: false` |
| keep, with a promise and no Color variants, 50 seeds | Always blue |
| keep, a direct draw of the same mask, 50 seeds | Blue and gray both turn up |
| keep, a look saved without promises while exploring | Ordinary slots: the local color or gray |
| keep, with promises left over from another look | The same: nothing promised |
| swap | Both ids and promises gone, new masks from Ga-Wahi |
| a page that can't show looks | Opens the waiting pack with its promises |
| time called forward while a look waits (Vahi only) | Local colors, and the look and its promises untouched |
| Maku's color, once possible, on an unpromised Huna | Can still turn up |

`tests/exploration.db.test.ts`, skipped without `TEST_DATABASE_URL`: an open in Ga-Wahi repeated with the same `client_request_id`, after `exploring` was changed to `null`, gives the same masks and colors and spends one pack, for `openPackPayload` and `openTimePayload`. And a look written with only `waitingLook`, as old code does it, over a row with leftover `waitingColors`, opens with nothing promised.

- [x] **Step 2:** `yarn test tests/localEngine.test.ts`. Expected: FAIL.
- [x] **Step 3: Implement.** Read the destination after the lock, with `DAILY_PACK_ID`. `finished` comes from the masks as they were before the first slot, at the open. `pick()` returns `Found[]` in both cases, from `pickMasks` with null promises on the whole island, so nothing asks for a number there that didn't before. A look saves its promises with its ids. Keeping it reads them, and hands them to `openMasks` whether or not there is a destination.
- [x] **Step 4:** It passes, with every existing test of packs unchanged. Run `tests/exploration.db.test.ts` and `tests/packLook.db.test.ts` on the throwaway database.
- [x] **Step 5: Documents.** In `docs/spec.md` a new section "Exploring a region" after "Hidden colors": the table of paths, the search, the color curve, favorites within the group, promises, the pair bonus with its limit, promotion or that there is none, and which packs. Link it from "Discovery logic", "Favorite masks", "X-ray", "Protodermis from pulls" and the +300% row of "Buff scaling", which says 400 per duplicate. In `docs/features/packs.md`: the new files, tests, and one line in "Watch out".
- [x] **Step 6:** Commit: `Open stored and called packs in the region a player explores`.

Added while building, on 31 December 2026:

- `clearStrayPromises` in the store. Before, a promise was only cleared with its look, so one left by old code could land on a later look at the same two masks. Every stored or called pack now clears promises that no look waits for, and writes nothing if there are none. A called pack leaves a waiting look alone.
- `tests/engineSequence.test.ts`: every pack flow without a destination, and every gift, recorded from the engine as it was before this task.
- A test in `tests/prismaStore.test.ts` that saving the timer writes none of the other columns.

### Task 8: Choosing a region (W10, W11)

**Files:** Create `lib/exploration/chooseRegion.ts`, `lib/exploration/words.ts` (only W10 and W11), `app/api/me/exploring/route.ts`, `tests/chooseRegion.test.ts`. Modify `lib/constants.ts`, `lib/clientConstants.ts`, `lib/types.ts`, `lib/engine.ts` (`mePayload`), `app/lib/knownMe.ts`, `docs/spec.md` (API), `docs/features/player-data.md`. Test: `tests/engine.test.ts`, `tests/knownMe.test.ts`, `tests/exploration.db.test.ts`.

**Interfaces**
- Consumes: `canExplore`, `regionOf`, the store methods of Task 6, `friendsRoute` as `app/api/me/eye-color/route.ts` uses it.
- Produces:

```ts
export function chooseRegion(isGuest: boolean, userId: string, region: RegionKey | null, store?: GameStore): Promise<RegionKey | null>;
// constants.ts, both answered with 409 and re-exported from clientConstants.ts
export const CANT_EXPLORE = "CANT_EXPLORE";
export const LOOK_WAITING = "LOOK_WAITING";
// MePayload. Null until all six alliances are reached. An older server leaves it out.
exploration: { region: RegionKey | null } | null;
// PATCH /api/me/exploring { region: RegionKey | null } -> { exploring: RegionKey | null }
```

- [x] **Step 1: Write the failing tests** in `tests/chooseRegion.test.ts`

| Test | Expect |
|---|---|
| five alliances | 409 `CANT_EXPLORE`, nothing saved |
| the sixth, scene not seen yet | Saved |
| choose, switch, go back to null | Each answer is what's saved. Masks, timer, storage, pity, favorites and company are deeply equal to before |
| a look waits, another region or null | 409 `LOOK_WAITING`, destination and look unchanged |
| a look waits, the same region | Its key, no error |
| an unknown region, an extra field, a number | 409 `BAD_REQUEST` from the route, as every refusal must be over 400 for `wasRejected` |
| nobody is signed in | 401 |

`tests/engine.test.ts`: `exploration` is null at five alliances, `{ region: null }` at six and `{ region: "ga" }` once chosen; with an unknown saved key it's `{ region: null }`; the whole payload never contains a promised color while a look waits. `tests/knownMe.test.ts`: a region this page doesn't know becomes null, and a payload without `exploration` stays without.

`tests/exploration.db.test.ts`, with `together`: an open and a switch from Ga-Wahi to Ta-Wahi in either order end with both done, every color from the region that came first, and `exploring` `ta`; two switches at once leave the second one; a switch that waits for an open that turns into a look gets `LOOK_WAITING`.

- [x] **Step 2:** FAIL. **Step 3:** implement, inside `store.atomically`, after `lockUserPackProgress(user.id, DAILY_PACK_ID)`, as `lib/saveFavorites.ts` does: moments first, then the same region, then the look. `mePayload` reads the destination only if `canExplore(entries)`.
- [x] **Step 4:** All pass, with the database ones. Update the API and `/api/me` in `docs/spec.md`, and the summary. Full check.
- [x] **Step 5:** Commit: `Let a player choose where to explore`.
- [ ] **Step 6:** Open PR 1, and say in it that Noah has to run `prisma/add-exploration.sql` before merging and before opening the preview.

Settled while building, on 31 December 2026: for a player whose saved region only a newer version knows, choosing the whole island saves nothing, as this version already shows that. Their region stays saved until they choose another. Step 6 was left to the orchestrating session.

### Task 9: The sheet for Noah

**Files:** Create `docs/superpowers/specs/2026-12-31-mata-nui-exploration/map.html`, a page that opens by itself, as the other mockups beside the designs do.

It needs no code from Tasks 1 to 8 and can be made at any time.

- [ ] **Step 1:** Read the soul, the pillars and the voice in `docs/IDENTITY.md`, and "Words and pictures", "Dialogs" and "Regions" in `docs/UI.md`.
- [ ] **Step 2:** Make the page. On a phone's width, with real masks and heads from `public/`:
  - A1 in two or three directions, one of them with some villages finished and one lit (A2, A3)
  - the map with nothing chosen, Ga-Wahi's card open, Ga-Wahi chosen, and a finished village
  - Home with the button above the village rows and below them, and the destination beside the pack (A4)
  - a table of W1 to W14, each with its place, what it has to say, and a draft marked **draft, not approved**
  - the two existing lines that say less than they could while exploring
- [ ] **Step 3:** Check it against the proposal: no empty spaces, percentages, names of undiscovered masks or progress bars, and nothing about hidden finds.
- [ ] **Step 4:** Commit: `Show Noah the map and its words`. Ask for gates 3 and 4. Record the answers in this file, with approved words in an appendix, before Task 10.

---

## Session D: the map and Home

Build only with approved words and art. Copy both exactly.

### Task 10: The button and the map

**Files:** Create `lib/exploration/view.ts`, `app/hooks/useExploring.ts`, `app/components/IslandButton.tsx`, `IslandMap.tsx`, `RegionCard.tsx`, `public/map/`, `tests/islandMap.test.ts`. Modify `lib/exploration/words.ts`, `app/components/HomeClient.tsx`, `Company.tsx`, `docs/UI.md`, `docs/features/home.md`, `docs/features/company.md`, `docs/spec.md` ("Main screen").

**Interfaces**
- Consumes: `me.exploration`, `PATCH /api/me/exploring`, `CompanyView`.
- Produces:

```ts
// view.ts
export interface Resident { character: CharacterId; worn: Worn | null; found: Worn[]; complete: boolean }
export interface RegionView { region: Region; residents: [Resident, Resident]; lit: boolean } // Toa, then Turaga
export function regionView(region: Region, view: CompanyView): RegionView;
/** Not before the last alliance scene is over. */
export function showsIsland(exploration: MePayload["exploration"] | undefined, waiting: Scene[]): boolean;

// useExploring.ts, shaped like useFavorites
export function useExploring(args: { region: RegionKey | null; refreshMe: () => Promise<void> | void }):
  { shown: RegionKey | null; save: (region: RegionKey | null) => Promise<boolean>; saving: boolean; error: string | null; clearError: () => void };

// IslandMap
{ view: CompanyView<CollectionMask>; exploring: ReturnType<typeof useExploring>; onClose: () => void }
```

- [x] **Step 1: Write the failing tests**

```ts
it("waits for the last alliance scene, and for nothing else", () => {
  const ally: Scene = { kind: "ally", keys: ["ally:onua"], characters: [] };
  const card: Scene = { kind: "full-power", keys: ["full:gali"], characters: ["gali"] };
  expect(showsIsland(null, [])).toBe(false);
  expect(showsIsland(undefined, [])).toBe(false);          // an older server
  expect(showsIsland({ region: null }, [ally])).toBe(false);
  expect(showsIsland({ region: null }, [card])).toBe(true);
});
```

`regionView`: Ga-Wahi is Gali then Nokama in what they wear; `found` is exactly `wearable()`; `complete` changes between five and six, not at Gali's full power at four; `lit` needs both; finds from an old save count; a blue Huna and what anyone wears change nothing.

With `renderToStaticMarkup`: the list has seven choices, the whole island and six regions, each a button with its name in text; the one chosen has `aria-pressed="true"` and W8 in words; a card has both swatches with their color names and `<MaskThumb>`s only for found masks; no `%`, no "of 6", no name of a mask not found and no companion's name anywhere in the markup, for a player with a hidden color too; the illustration has an empty `alt` and its regions aren't in the tab order twice.

- [x] **Step 2:** FAIL.
- [x] **Step 3: Implement.** The map fills the screen: `useFullScreen`, `useFocusTrap`, `usePopup` for the button, Escape and `<SheetClose>` to close, as in "Dialogs" in `docs/UI.md`. Touching a region, in the picture or the list, only opens its card. Only the confirm button saves, with `busy` while it does. `useExploring` uses `saveChange`, shows the choice at once and goes back if it's refused, with the server's words for `LOOK_WAITING` and `CANT_EXPLORE` and no reference number (`PLAIN` in `app/lib/errors.ts`). `HomeClient` passes the button to `<Company>`, and the open map counts as covered (`onCover`), so no scene plays over it. The sixth alliance's gift opens in a dialog over the page, so nothing more is needed to leave it alone. Reduced motion: the map fades in whole.
- [x] **Step 4:** Tests pass. In the browser, on a phone's size and a desktop's: a keyboard alone can open, choose, confirm and close, and focus comes back to the button; a refused save (a waiting look) goes back and says W10; a second tab shows the new destination after it's reloaded; with reduced motion nothing moves; nothing on Home jumps for a player without six alliances.
- [x] **Step 5:** `docs/UI.md`: "The map" under "Shared vocabulary", and that it's silent and why. `docs/spec.md`, "Main screen". The two summaries, with the new files and tests. **Step 6:** Commit: `Open a map of the island from Home`.

**As built**, on 1 January 2027:

- As Noah chose P-b, `HomeClient` puts the button right under `<Company>` and above the shrine's, so `Company.tsx` and `docs/features/company.md` didn't change.
- "The whole island" has a small card too, with W3 and W7's second button, so that only a card's button ever saves.
- The found masks are plain pictures with their names for screen readers, as on the sheet. `<MaskThumb>` is a button, and there's nothing to pick.
- `useExploring` also gives `saved`, the region that counts, so a card's button doesn't change under a finger while it's being saved. It takes the whole `exploration` of `/api/me`, as a newer answer can name an earlier region again.
- `app/lib/islandLayout.ts` has where things are in the picture. A region is found by what's closest, as `map-art.py` drew it.

### Task 11: The destination beside the pack

**Added on 1 January 2027:** E1 (`meaningOf` in `lib/powers.ts`) and E2 (`lookFacts` in `lib/lookCopy.ts`) change while exploring, as Decisions says. Test both in a region, in a finished region and on the whole island. E2 is its own commit.

**Files:** Create `app/components/Destination.tsx`, the art of A4 in `public/map/`. Modify `app/components/HomeClient.tsx`, `docs/UI.md`. Test: `tests/islandMap.test.ts`, `tests/packArea.test.ts`.

**Interfaces:** Consumes `exploring.shown` and the map's `show`. Produces `<Destination region={Region} onOpen={() => void} />`, a child of `<PackArea>` before `<TimeCall>`.

- [x] **Step 1: Write the failing tests:** W9 with the region's name is in the markup, and so is its button; its picture is hidden from screen readers; on the whole island there's nothing at all, and `PackArea` has one button as today.
- [x] **Step 2:** FAIL. **Step 3:** implement. The picture moves transforms and opacity only, and stands still with reduced motion. No prompt before a pack: pressing the pack still opens it. The pack stays the biggest thing on the page.
- [x] **Step 4:** PASS, and in the browser the line follows a switch at once. **Step 5:** `docs/UI.md`. Commit: `Show where the next pack comes from`.

**As built**, on 1 January 2027:

- E1 depends on `lacksSomething` and E2 on `lacksColor`, both in `lib/exploration/view.ts`. They ask only what the player has found.
- [x] **E2's words.** The server works out `missing_color` for each mask of a look (`lib/packs/look.ts`), from the masks it has just read. The page's own list can be a moment behind after a pack, and would then call a color missing that was just found. `lookFacts` turns it into the line, and the words are in `missingLine`.
- `usePopup`'s `show` can be given the button that opened something, as the map has two. Focus goes to the other one if the line is gone by then.

### Task 12: Villages that change for good

**Files:** Modify `app/components/IslandMap.tsx`, `RegionCard.tsx`, `lib/exploration/words.ts`, `docs/UI.md`. Add the art of A2 and A3 to `public/map/`. Test: `tests/islandMap.test.ts`.

**Interfaces:** Consumes `complete` and `lit` of `RegionView`. Produces nothing new. Nothing is saved, so old saves show it at once.

- [x] **Step 1: Write the failing tests:** at five finds a resident's detail isn't in the markup, at six it is; with both it's the lit village and W13; with all six villages finished every one is lit; a finished card says W6 and an unfinished one doesn't hint that there is one.
- [x] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS, then the full check.
- [x] **Step 5:** Commit: `Change a village on the map as its people get their masks`.
- [ ] Open PR 2.

**As built**, on 1 January 2027:

- The art is in `<region>-toa.png`, `-turaga.png` and `-lit.png`, in layers over `island.png`.
- W13 is the description of a region's button in the list, as the picture itself is passed by. A lit village says both people's lines and then the one about the lights.
- After a review: a refusal that comes once the map is closed floats above the navigation bar, and the map closes by itself if exploring isn't possible anymore. `tests/homeMap.test.ts` runs Home with its real hooks, with the help of `tests/runComponent.ts`.
- A test on the new art found that touching one end of Po-Wahi's village opened Onu-Wahi. Each village now has its own box in `islandLayout.ts`, tried before the closest region.

---

## Session E: playtest, then the scenes

### Task 13: Playtest

**Files:** Create `docs/superpowers/specs/2026-12-31-mata-nui-exploration/playtest.md`. Change constants only on Noah's word.

- [ ] **Step 1:** On a local throwaway database, make one player just past the sixth alliance, one with all Commons of Ga-Wahi and a missing blue Miru, one with a capped company and both local masks as favorites, and one whose storage shrank under a waiting look. Write down how to make each.
- [ ] **Step 2:** Try them, and write down what happens: can someone predict a Ga-Wahi find, explain a gray one, name their active favorite and go back to ordinary draws? Does a visit with only Commons still feel like that place? How soon do full power, companions, Golden Mask moments and `light` come, next to the simulation? How does 800 feel when a full favorite passes it on? Keep hidden finds out of anything public.
- [ ] **Step 3:** List the changes worth making, each with a recommendation, for Noah. Commit: `Record how exploring plays`.

### Task 14: Somewhere to linger (A5, W14)

**Noah said no on 1 January 2027: skip this task.**

**Files:** Create `app/components/RegionScene.tsx`, `RegionScene.module.css`, the art of A5 in `public/map/`. Modify `app/components/RegionCard.tsx`, `docs/UI.md`. Test: `tests/islandMap.test.ts`.

**Interfaces:** Produces `<RegionScene region={Region} worn={Worn | null} />`, with the Toa's mask as they wear it now.

Build Ga-Wahi alone first and show it to Noah. The other five follow only after that.

- [ ] **Step 1: Write the failing tests:** the scene is there with no packs ready; it's a button with its W14 name; it shows the mask Gali wears; nothing in it can be claimed, counted or saved, so it takes no callback.
- [ ] **Step 2:** FAIL. **Step 3:** implement. A tap answers once and ends where it began, never loops, and moves only transforms and opacity. With reduced motion it's a still. Silent.
- [ ] **Step 4:** PASS, and smooth on a phone. `docs/UI.md`. Full check. **Step 5:** Commit: `Add somewhere to linger in each region`. Open PR 3.

---

## Where each of the proposal's test cases is

| Case | Task |
|---|---|
| Five to six alliances | 1, 8, 10 |
| Old saves | 1 (moments), 6 (columns), 10 (the map) |
| Both regional grays | 1 |
| Legacy Gray | 1 as `standard`, which `tests/prismaStore.test.ts` already makes of an old row |
| Huna at zero and at the limit | 2 |
| Two copies in one pack | 3 (choice), 4 (Protodermis) |
| All gifts | 7 |
| Pending looks | 6, 7, 8 |
| Simultaneous switches | 8 |
| Retries | 7 |
| Vahi, the mask and the pack it calls | 2, 3, 7 |
| Secret variants | 1, 2, 7, 10 |
| The pack that completes a village | 4, 7 |
| Capped gains, and passing them to another mask | 4 |
| Leaving restores ordinary odds at once | 7 |
| Traveling changes no masks or storage | 8 |
| Zero and full Discovery are identical: plain, with a Common favorite, and with all six found | 3 |
| A successful search is always the local color, without Huna and after keeping a look | 2, 3, 7 |
| A direct draw of the same mask can be gray | 2, 7 |
