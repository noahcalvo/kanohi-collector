# Akaku's X-ray Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Akaku sometimes lets the player look inside a pack before opening it, and swap that pack once.

**Architecture:** Drawing a pack splits into picking the masks and awarding them. A look does the first half and saves the two mask ids on the row that holds the pack timer; the player's choice does the second half through the same route. The reveal gets one new stage, `look`, where a scope is moved over the pack.

**Tech Stack:** Next.js 14, React 18, TypeScript 5.4, Prisma 6 with Postgres, Tailwind 3.4, Vitest 1.6.

**Spec:** [`2026-12-28-akaku-xray-design.md`](../specs/2026-12-28-akaku-xray-design.md). The look reference is option B in [`proposals.html`](../specs/2026-12-28-akaku-xray/proposals.html).

## Global Constraints

- **Starts only once the arrivals work is on `main`** (`lib/company/cast.ts` exists there). Then bring this branch up to date with `main` first.
- Chance of a look: the company's `inspection` power, 10% per level at the wearer's share, limit 0.5. Pure chance, no counter.
- X-rays never show or send a color. Colors aren't drawn until the pack is opened.
- A pack is spent only when it's opened. At most one look waits per player. The starter pack never gets one.
- Pack odds, level costs and the pack timer don't change. No new dependency.
- Every line in the spec's "Words" table is used exactly.
- `docs/UI.md` applies: pale page, no HUD, shared `<Button>`, `RARITY_STYLES`, `z-*` names.
- `tsconfig` targets ES5: no `for…of` over a Map or Set. Tests are `tests/*.test.ts`, Node only, relative imports.
- Every task ends with `npx vitest run` and `npx tsc --noEmit` clean, then a commit on this branch. Nothing is pushed, and the live database isn't touched, until Noah asks.

## Calls made here

- **The choice names the masks it was made for.** The server compares them with the waiting look, so a choice made on one device can't decide a newer look from another.
- **The browser says it can show a look (`can_look`).** A page opened before the release doesn't, so it never gets one, and a waiting look opens there as if kept.
- **Someone the player hasn't met isn't named.** After "Open next", Kopaka's own scene may still be waiting. The line is then "Someone's Akaku can see into this pack.", as "Who wears it?" already does. *New words, for Noah to approve.*
- **If nobody wears an Akaku any more,** a waiting look shows no line above the button.
- **"Colors to find" shows only for a mask you own that has some left.** One left reads "1 color to find".
- **Retry repeats the choice; closing forgets it.** After closing, "Open pack" shows the look again.

## Review Focus

- A tab left open across the release opens a pack: it gets a pack, never an answer it can't read (Task 3).
- The same look is open on two devices, one keeps it and then gets a newer look, and the other presses Swap: nothing opens, and it says the pack was already opened (Task 3).
- The line names nobody the player hasn't met, and nobody who has taken the Akaku off (Tasks 3 and 5).
- Keep or Swap fails on a bad connection: Retry sends the same choice, and closing instead brings the look back undecided (Task 5).
- A double press on "Look for me", or Enter held down, must not press Keep or Swap (Tasks 5 and 7).

## Files

| File | Job |
|---|---|
| `lib/packs/look.ts` | New. What a look says about its masks and who gave it |
| `lib/lookCopy.ts` | New. Every line of the look |
| `lib/maskColors.ts` | Takes over `getAvailableColors` from `engine.ts`, so the browser can load `look.ts` |
| `lib/engine.ts` | Splits the draw; gives looks and carries out choices |
| `lib/store/*`, `prisma/schema.prisma`, `prisma/add-waiting-look.sql` | The saved look |
| `lib/packs/service.ts`, `reserve.ts`, `app/api/packs/open/route.ts` | A look gives its request id back |
| `app/lib/packReveal.ts`, `packRequest.ts`, `app/hooks/usePackReveal.ts`, `usePackOpening.ts` | The new stage, and sending the choice |
| `app/lib/scope.ts` | New. Where the scope is and what it has found. No DOM |
| `app/lib/xray.ts` | New. The X-ray colors and drawing |
| `app/components/PackScope.tsx`, `PackLookWords.tsx` | New. The scope on the pack; the words and buttons under it |
| `app/components/PackRevealScene.tsx`, `PackOpeningModal.tsx`, `HomeClient.tsx` | Put it together |

---

### Task 1: The power and its words

**Files:** Modify `lib/constants.ts`, `lib/clientConstants.ts`, `lib/labels.ts`, `lib/staticData.ts`. Test `tests/maskPowers.test.ts`, `tests/company.test.ts`.

**Interfaces — Produces:** `POWER_LIMITS.INSPECTION = 0.5`; `hasPower("INSPECTION")` is true.

- [ ] Change the "unbuilt powers" tests in `maskPowers.test.ts` to cover `FRIEND_BONUS` only, and add:

```ts
expect(formatBuffValue("INSPECTION", 0.1)).toBe("Sees into 10% of packs");
expect(formatBuffValue("INSPECTION", 0.05)).toBe("Sees into 5% of packs");
expect(formatBuffValue("INSPECTION", 0.9)).toBe("Sees into 50% of packs");
expect(getBuffDescription("INSPECTION")).toBe(
  "Sometimes shows the masks in a pack before you open it, and lets you swap that pack once",
);
expect(maskById("5").description).toBe("Great Mask of X-Ray Vision, showing what some packs hold.");
expect(BUFF_LABELS.INSPECTION).toBe("X-ray");
```

- [ ] In `company.test.ts`, using `companyPowers`: Kopaka in a white level 1 Akaku gives `inspection` 0.1; you in the same mask without Vahi give 0.05; Kopaka and you at level 5 together give 0.5, not 0.75.
- [ ] Run `npx vitest run tests/maskPowers.test.ts tests/company.test.ts`; expect failures. Implement: take `INSPECTION` out of `UNBUILT_BUFF_TYPES` and its todo, add the limit and the words. Run again; expect a pass.
- [ ] Commit: `feat: give the Akaku its power and words`.

### Task 2: Saving a look

**Files:** Modify `prisma/schema.prisma`, `lib/store/gameStore.ts`, `memoryStore.ts`, `prismaStore.ts`. Create `prisma/add-waiting-look.sql`. Test `tests/store.test.ts`.

**Interfaces — Produces**, on `GameStore`:

```ts
/** The masks of a pack that was looked into but not opened yet, or none. Read it under the lock. */
getWaitingLook: (userId: string, packId: string) => Promise<string[]>;
/** Only a look or an open may call this. No masks: nothing is waiting. */
saveWaitingLook: (userId: string, packId: string, maskIds: string[]) => Promise<void>;
```

The column is `waitingLook String[] @default([])` on `UserPackProgress`. It stays out of the `UserPackProgress` type in `lib/types.ts`, so `upsertUserPackProgress` can't carry an old value back over it.

- [ ] Write the tests against the memory store: none waits at first; `["7","3"]` comes back in that order; it's still there after `upsertUserPackProgress` with a progress read before it was saved; `[]` clears it.
- [ ] Run `npx vitest run tests/store.test.ts`; expect failures. Implement both stores, then `npx prisma generate`. Run again; expect a pass.
- [ ] Write the SQL from `npx prisma migrate diff` between `main`'s schema and this one, with `ADD COLUMN IF NOT EXISTS` and the same opening comment as `add-company-and-story.sql` (what it adds, that the site works before and after, safe to run again). The diff must contain that one column and nothing else.
- [ ] Commit: `feat: save a look into a pack`.

### Task 3: Looking, keeping and swapping

**Files:** Create `lib/packs/look.ts`. Modify `lib/engine.ts`, `lib/maskColors.ts`, `lib/constants.ts`, `lib/clientConstants.ts`, `lib/types.ts`, and the imports in `tests/colors.test.ts` and `tests/maskCatalogue.test.ts`. Test `tests/packLook.test.ts`.

**Interfaces — Consumes:** Task 1's limit, Task 2's store methods. **Produces:**

```ts
// lib/types.ts
export type LookAction = "keep" | "swap";
/** A choice, and the masks it was made for. */
export interface LookChoice { action: LookAction; mask_ids: string[] }
export interface LookMask {
  mask_id: string;
  name: string;
  rarity: Rarity;
  level: number | null; // null: new to the player
  colors_to_find: number;
}
export interface PackLook { by: CharacterId | null; masks: LookMask[] }
export type PackAnswer = OpenResult | { look: PackLook };

// lib/constants.ts, also exported from clientConstants.ts
export const LOOK_GONE = "LOOK_GONE";
export const LOOK_GONE_LINE = "This pack was already opened.";

// lib/packs/look.ts
export function isLook(answer: PackAnswer): answer is { look: PackLook };
export function describeLook(maskIds: string[], company: CompanyMember[], masks: OwnedMask[]): PackLook;

// lib/engine.ts
export async function openPackForUser(
  user: User,
  packId: string,
  opts?: { seed?: string; canLook?: boolean; choice?: LookChoice },
  store?: GameStore,
): Promise<PackAnswer>;
```

`openPack` keeps its signature and its `OpenResult`, and never passes `canLook`.

- [ ] Write `packLook.test.ts` with `fakePlayer.ts`. Kopaka wears a white Akaku unless it says otherwise. `seeing()` tries seeds until a look comes.

| Test | Asserts |
|---|---|
| how often | over 2,000 fresh players, seeds `look-0` up: level 1 gives 8–12% looks, level 5 gives 45–55%, and nobody in an Akaku gives 0 |
| a look spends nothing | packs, guaranteed-Rare counter and owned masks are unchanged; two masks wait |
| it has no color | each mask of the answer has exactly the keys `mask_id`, `name`, `rarity`, `level`, `colors_to_find` |
| its facts | owned at level 4 → `level: 4`; not owned → `level: null`; Vahi → `colors_to_find: 0` |
| who gave it | Kopaka, and you with Vahi, both at full power → `kopaka`; Tahu at full power in a red one and you at half → `tahu`; Tahu and you both at half → `you`; Akaku taken off since → `null` |
| it waits | asking again with another seed, after taking the Akaku off, gives the same two masks |
| keep | opens exactly those masks in that order, spends one pack, and nothing waits |
| swap | with a seed that draws other masks: opens the new ones, spends one pack, gives no look at level 5 over 200 seeds, and nothing waits |
| guaranteed Rare | at 20: the look holds a Rare or better, and so does the pack after a swap, which then resets the counter |
| a swapped Rare doesn't count | at 5: look holds a Rare, swap to two Commons → 6 |
| the wrong look | a choice with nothing waiting, or for other masks than the ones waiting, throws `statusCode` 409, code `LOOK_GONE`, message `LOOK_GONE_LINE`, and changes nothing |
| an old page | without `canLook` there's never a look at level 5 over 200 seeds, and a waiting one is opened as kept |
| the starter pack | `openTutorialCommonsOnlyPack` leaves a waiting look alone |
| the log | keep and swap each append one `pack_choice` event with `{ action, mask_ids }` |

- [ ] Run `npx vitest run tests/packLook.test.ts`; expect failures.
- [ ] Move `getAvailableColors` to `lib/maskColors.ts` and write `look.ts`. `colors_to_find` counts available colors other than `standard` that aren't unlocked. `by` is the wearer with the largest `powerShare`; on a tie Kopaka, then cast order.
- [ ] Split the draw in `engine.ts`: `pickMasks(count, guaranteed, buffs, owned, rand): Mask[]` does rarity, mask and discovery for every mask, counting each pick as owned for the next. The award loop then runs over those masks. Under the lock, in this order: a choice that doesn't match the waiting masks throws `LOOK_GONE`; no pack ready throws `PACK_NOT_READY`; a waiting look is returned if `canLook` and there's no choice; with none waiting and `canLook`, `rand() < buffs.inspection`, as the seed's first draw, picks, saves and returns a look; anything else opens the waiting masks, or fresh ones for a swap or when none wait, and clears the look.
- [ ] Run the new tests with `tests/engine.test.ts`, `tests/colors.test.ts` and `tests/maskCatalogue.test.ts`; expect a pass.
- [ ] Commit: `feat: look into a pack, then keep it or swap it`.

### Task 4: The route

**Files:** Modify `lib/packs/reserve.ts`, `lib/packs/service.ts`, `app/api/packs/open/route.ts`. Test `tests/packLookService.test.ts`, `tests/packLook.db.test.ts`.

**Interfaces — Consumes:** `openPackForUser`, `isLook`. **Produces:** `POST /api/packs/open` takes `pack_id`, `client_request_id`, and optionally `can_look: boolean` and `choice: { action: "keep" | "swap", mask_ids: [string, string] }`. It answers with a `PackAnswer`. `openPackPayload` takes `canLook` and `choice` in its `args` and returns `PackAnswer`. `releasePackOpen(tx, id: string): Promise<void>` deletes a claim.

- [ ] Write `packLookService.test.ts` with `lib/engine`, `lib/packs/reserve` and `lib/store/prismaStore` mocked: a look releases the claim and saves no pulls; an opened pack keeps it and saves two; an id that already opened a pack is replayed without calling the engine, whatever choice comes with it; `canLook` and `choice` reach the engine.
- [ ] Run it; expect failures. Implement; expect a pass.
- [ ] Write `packLook.db.test.ts`, skipped without `TEST_DATABASE_URL` like `packOverlap.db.test.ts`: two first requests at once with one id get the same look; the choice with that same id opens it; Keep sent twice at once spends one pack and both answers match; Keep and Swap at once with different ids open one pack and the other gets a 409; `packStatus` during a waiting look leaves it in place.
- [ ] These need Postgres, which this computer didn't have when this was written. If it still doesn't, ask Noah before installing one, and say in the final report if they never ran.
- [ ] Commit: `feat: answer an open with a look`.

### Task 5: The reveal waits for a choice

**Files:** Create `lib/lookCopy.ts`. Modify `app/lib/packReveal.ts`, `app/lib/packRequest.ts`, `app/hooks/usePackReveal.ts`, `app/hooks/usePackOpening.ts`. Test `tests/packReveal.test.ts`, `tests/packRequest.test.ts`, `tests/lookCopy.test.ts`.

**Interfaces — Consumes:** the types and `LOOK_GONE` from Task 3. **Produces:**

```ts
// packReveal.ts: stage "look" between "waiting" and "sealed"
// PackReveal gains `choice: LookAction | null`, null in CLOSED
// RevealEvent: { type: "open"; choice?: LookAction } and { type: "look" }; the others stay as they are

// packRequest.ts
export type PackRequest = { id: string; lost: boolean; choice?: LookChoice };
export function isLookGone(err: unknown): boolean;
export function afterFailedOpen(kept: PackRequest | null, id: string, err: unknown, choice?: LookChoice): PackRequest | null;
export function forgetChoice(kept: PackRequest | null): PackRequest | null;

// usePackReveal: begin(choice?: LookAction), look(look: PackLook); `dialog` also has `look: PackLook | null`,
// which only closing, or begin() without a choice, clears
// usePackOpening: also returns choose(action: LookAction): void and canRetry: boolean

// lookCopy.ts
/** Who to name: "someone" if the player hasn't met them yet. */
export function lookGiver(look: PackLook, unmet: CharacterId[]): Known | null;
export function lookLine(by: Known | null): string | null;
export function lookFacts(mask: LookMask): { title: string; colors: string | null };
export function guessLine(choice: LookAction | null, rarity: Rarity): string | null;
export function lookAnnouncement(by: Known | null): string;
export function foundAnnouncement(look: PackLook): string;
export const LOOK_BUTTON, ONE_FOUND_LINE, KEEP_QUESTION, KEEP_BUTTON, SWAP_BUTTON, FRESH_LINE;
```

- [ ] Write the reveal tests: open → look → open with `keep` → ready goes `waiting`, `look`, `waiting`, `sealed`, and `choice` stays `keep` to the end; `look` does nothing outside `waiting`; tear, skip, continue, time and close do nothing during `look`; a failed choice gives `error`, and opening again with it gives `waiting` with that choice; a plain open afterward has `choice: null`.
- [ ] Write the request tests: a lost Keep keeps `{ id, lost: true, choice }`; a Keep turned down with 429 keeps `{ id, lost: false, choice }`; `forgetChoice` keeps the id and `lost` only; `LOOK_GONE` gives `null` even if an earlier attempt was lost; the existing cases are unchanged.
- [ ] Write the copy tests with the exact words:

```ts
expect(lookGiver(byKopaka, [])).toBe("kopaka");
expect(lookGiver(byKopaka, ["kopaka"])).toBe("someone");
expect(lookGiver(byNobody, ["kopaka"])).toBeNull();
expect(lookLine("kopaka")).toBe('Kopaka turns his scope on the pack. "Hold still."');
expect(lookLine("tahu")).toBe("Tahu's Akaku can see into this pack.");
expect(lookLine("you")).toBe("Your Akaku can see into this pack.");
expect(lookLine("someone")).toBe("Someone's Akaku can see into this pack.");
expect(lookLine(null)).toBeNull();
expect(lookFacts(huna)).toEqual({ title: "Huna, level 4", colors: "3 colors to find" });
expect(lookFacts(miru)).toEqual({ title: "Miru, new", colors: null });
expect(guessLine("keep", "RARE")).toBe("What color is it?");
expect(guessLine("keep", "MYTHIC")).toBeNull();
expect(guessLine("swap", "MYTHIC")).toBe("Which mask is it?");
expect(lookAnnouncement("tahu")).toBe(
  "Tahu's Akaku can see into this pack. Press Look for me to find out which masks are inside.",
);
expect(lookAnnouncement(null)).toBe("Press Look for me to find out which masks are inside.");
expect(foundAnnouncement(look)).toBe("Huna, level 4, 3 colors to find. Miru, new. Keep this pack?");
```

  Also the constants: `Look for me`, `One more in there.`, `Keep this pack?`, `Keep it`, `Swap it`, `A fresh pack. No looking this time.`
- [ ] Run the three files; expect failures. Implement the pure parts; expect a pass.
- [ ] Wire `usePackOpening`: every open sends `can_look: true` and the kept choice, if any. A look keeps the id for the choice (`lost: false`) and calls `look()`. `choose` does nothing while a request runs. A swap's answer isn't shown until the old pack has had `SWAP_LEAVE_MS = 450` to leave, or 0 with reduced motion. Closing calls `forgetChoice`. On `LOOK_GONE` the message is `LOOK_GONE_LINE` alone, without a reference number, and `canRetry` is false.
- [ ] Commit: `feat: add the look to the pack reveal`.

### Task 6: The scope and the X-ray

**Files:** Create `app/lib/scope.ts`, `app/lib/xray.ts`, `app/components/PackScope.tsx`. Modify `app/lib/relief/mesh.ts`. Test `tests/scope.test.ts`, `tests/xray.test.ts`.

**Interfaces — Consumes:** `LookMask`, `Relief`. **Produces:**

```ts
// scope.ts, in units of a pack 240 wide and 180 high
export interface Scope { x: number; y: number; rested: [number, number]; mode: "drift" | "held" | "seeking"; ms: number }
export const SCOPE_START: Scope;
export function stepScope(scope: Scope, ms: number, calm: boolean): Scope;
export function holdScope(scope: Scope, x: number, y: number): Scope;
export function seek(scope: Scope): Scope;
export function foundMasks(scope: Scope): [boolean, boolean];

// xray.ts
export const XRAY_TONES = ["#2f5f8f", "#4f82b3", "#7faad3", "#9cc3e6", "#b5d5f0", "#d9ecfb", "#ffffff"];
export function drawXray(canvas: HTMLCanvasElement, relief: Relief): void;

// mesh.ts
export async function loadRelief(maskId: string): Promise<Relief>; // loadMesh uses it

// PackScope.tsx
export interface PackScopeHandle { lookForMe(): void }
// props, with forwardRef; `done` shows both X-rays and no scope
{ masks: LookMask[]; calm: boolean; done: boolean; onFound: (count: number) => void }
```

Numbers, from the proposals: masks centered at (66, 98) and (176, 92), 112 wide, turned −7° and 6°. The scope starts at (52, 100) with a radius of 47. Within 34 of a center for 380 ms finds a mask. Drift is `x = 50 + 16 sin(1.1 t)`, `y = 98 + 12 sin(1.7 t)`, `t` in seconds. Seeking closes `1 − 0.004^(ms / 700)` of the distance per step, first mask first.

- [ ] Write the scope tests, in steps of 16 ms: 10 s of drift finds nothing; held on a center for 400 ms finds that one only; passing over it for 100 ms doesn't; drifting over a mask never counts; what was found stays found after moving away; seeking from the start finds both in 700 to 1,300 ms; with `calm` it doesn't drift, and seeking finds both in one step; a finger outside the pack leaves the scope within 10 units of its edge.
- [ ] Write the X-ray tests with a fake canvas that records `fillRect` and `fillStyle`: for each of the 13 masks' real `relief.json`, one square per pixel that isn't `"."`, only `XRAY_TONES`, and a canvas of `width` × `height`.
- [ ] Run both; expect failures. Implement; expect a pass.
- [ ] Build `PackScope`: pale film and the X-rays inside a circular `clip-path`, a ring drawn like the proposals', and each found mask outside the clip so it stays. It moves by `requestAnimationFrame`, writing to `style`, and stops when both are found. `touch-action: none` and pointer capture are on the pack only. If a relief doesn't load, that mask is `maskShapeStyle(mask_id)` filled with `DARK_SHAPE`. It's `aria-hidden`.
- [ ] Commit: `feat: draw the scope and the X-ray`.

### Task 7: Put it in the pack dialog

**Files:** Create `app/components/PackLookWords.tsx`. Modify `PackRevealScene.tsx`, `PackOpeningModal.tsx`, `HomeClient.tsx`, `app/lib/revealAnimator.ts`, `app/lib/packReveal.ts`, `tailwind.config.ts`. Test `tests/packLookWords.test.ts`, `tests/packReveal.test.ts`.

**Interfaces — Consumes:** everything from Tasks 5 and 6. **Produces:** `PackLookWords` with props `{ look: PackLook; by: Known | null; found: number; onLook: () => void; onChoose: (action: LookAction) => void }`; `looksForMe(stage: RevealStage, found: number): boolean` in `packReveal.ts`; optional `onChoose` on the modal, as the tutorial has no looks.

- [ ] Write the tests: the markup shows the line and "Look for me" at 0 found, "One more in there." and the button at 1, and at 2 the question, both masks' facts, "Keep it" and "Swap it" but no "Look for me"; `looksForMe` is true only in `look` with fewer than 2 found.
- [ ] Run; expect failures. Implement; expect a pass. Each mask's facts are a chip in its `RARITY_STYLES[rarity].badge`, with the colors line under it. "Keep it" is primary, "Swap it" secondary.
- [ ] In the scene, `look` shows `PackScope` over the pack. It stays with `done` while a choice is on its way, so the masks leave with a swapped pack, and is gone by `sealed`. Space and Enter start it when `looksForMe` is true, and otherwise do nothing in this stage, so they can't choose. When both are found, focus moves to the question (`tabIndex={-1}`), not to a button. The two buttons ignore a press that `isStrayClick` says began before the question appeared.
- [ ] The pack holds still during `look` and rocks again after it: the animator sets `animationPlayState` to `running` in `waiting` and `sealed`, else `paused`. After a swap, the old pack leaves to the left while `waiting`, and the new one arrives from the right and stays put for every later stage. With reduced motion both only fade.
- [ ] After a swap, `FRESH_LINE` stands above the tear line. The dark shape uses `guessLine`.
- [ ] The modal announces `lookAnnouncement`, then `foundAnnouncement` once both are found, and after a swap `FRESH_LINE` followed by the usual tear announcement. It keeps `found`, back to 0 whenever the stage isn't `look`. `by` is `lookGiver(look, wear.view.unmet)`. Home passes `onChoose`, and `onRetry` only when `canRetry`.
- [ ] Commit: `feat: look inside a pack with the scope`.

### Task 8: Check it, document it, prepare the release

**Files:** Modify `docs/UI.md`, `docs/spec.md`, `README.md`.

- [ ] `docs/UI.md`: the look as part of the pack exception, and "X-ray" in the shared vocabulary as `XRAY_TONES`, for X-rays only. `docs/spec.md`: the power, its limit, the saved look, and `can_look` and `choice` on the route. `README.md`: the list of powers.
- [ ] Run together: `npx vitest run`, `npx tsc --noEmit`, `npx next lint`. Then `npx next build`.
- [ ] In a browser at 375×667 and 1280×900, with the route's answers faked if there's no database: keep and swap, each by drag, by button and by keyboard; reduced motion; a 3 s answer; a failed Keep, then Retry; a failed Swap, then Close and "Open pack"; `LOOK_GONE`; a reload during a look; a relief that doesn't load; the same mask twice; Vahi. At 375×667 nothing scrolls. Press "Look for me" twice quickly, and hold Enter: neither chooses. No console errors.
- [ ] Watch ten looks in a row. If the tenth is a chore, shorten the rest and seek times and say so.
- [ ] Write the release steps in the pull request text: run `prisma/add-waiting-look.sql` on the live database, then deploy. Going back is safe: the old site ignores the column, and a waiting look's pack is still in storage.
- [ ] Ask Noah to try it on his phone: how the scope feels under a finger, and whether it's still fun the tenth time.
- [ ] Commit: `docs: describe the X-ray`.
