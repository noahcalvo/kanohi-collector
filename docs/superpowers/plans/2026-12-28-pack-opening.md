# Pack Opening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Opening a pack is something the player does: tear it, guess the shape, watch it fill with color, and tilt the mask in the light.

**Architecture:** A pure state machine decides which stage a reveal is in, and one hook runs it for both Home and the tutorial. Pure functions turn "stage and time" into positions. An animator applies them each frame to the pack, a WebGL relief of the mask, and a still picture that stands in when WebGL can't be used. The dialog around it keeps its scroll lock, focus, errors and final cards.

**Tech Stack:** Next.js 14, React 18, TypeScript 5.4, Tailwind 3.4, plain WebGL 1, Vitest 1.6.

**Spec:** [`docs/superpowers/specs/2026-12-28-mask-art-and-reveal-design.md`](../specs/2026-12-28-mask-art-and-reveal-design.md), Part 2 and Limits. Motion numbers come from its `demo.html`, light from its `mask-review.html`. Part 3 (equipping) gets its own plan.

## Global Constraints

- No new dependency. No database, odds or stored-value change.
- The retry and replay behavior in `usePackOpening` stays as it is, and its tests keep passing.
- Nothing may depend on the relief: no WebGL, a lost context or late data shows the still picture through the same stages.
- One WebGL canvas at a time, only inside the pack dialog. Drawing stops when nothing moves.
- Reduced motion: no tear movement, rise, sway or sparkles. Tilting still works.
- Closing is possible only at the end or after an error.
- `tsconfig` targets ES5: no `for…of` over Maps or Sets, and no spreading them.
- Tests are `tests/*.test.ts`, Node only, relative imports. Every task ends with `npx vitest run` and `npx tsc --noEmit` clean.
- Commit only when Noah asks.

## Review Focus

- The press that finishes the tear, or skips ahead, must not also skip or press Continue. A held Space or Enter mustn't either (Tasks 1 and 4).
- A phone at 120 frames a second: the mask must swing back at the same speed as at 60 (Task 2).
- The page goes to the background mid-reveal: it ends up on the mask, never stuck (Tasks 1 and 4).
- A pack with the same mask twice, or a Common after a Mythic: the second reveal must show its own mask, color, light and sparkles (Task 4).
- The mask's name must not leak while it's a dark shape, to eyes or to a screen reader (Task 4).

## Files

| File | Job |
|---|---|
| `app/lib/packReveal.ts` | Stages, what moves between them, and how long each lasts |
| `lib/maskFinish.ts` | Finish, sparkles and pack light for a color and rarity |
| `app/lib/packTear.ts` | How far a swipe has torn the pack |
| `app/lib/revealMotion.ts` | Where the mask and pack are at a moment, and the tilt |
| `app/lib/relief/mesh.ts` | Relief file to blocks, slopes and rim points |
| `app/lib/relief/view.ts` | Where a point of the turned mask lands on screen |
| `app/lib/relief/renderer.ts` | WebGL: shaders, drawing, lost context |
| `app/lib/revealAnimator.ts` | Moves the pack and mask each frame, in relief or as a still picture |
| `app/hooks/usePackReveal.ts` | Runs the stages; used by Home and the tutorial |
| `app/hooks/usePrefersReducedMotion.ts` | The player's motion setting |
| `app/components/PackRevealScene.tsx` | The pack, the mask, and the words and button under them |

Removed: `OpeningPack`, `PackRevealStage`, `RevealMotes` (rarity sparkles replace the motes), `useRevealStart`, `packTiming`, and their Tailwind animations.

---

### Task 1: Stages, finishes and the tear

**Files:** Create `app/lib/packReveal.ts`, `lib/maskFinish.ts`, `app/lib/packTear.ts`. Test `tests/packReveal.test.ts`, `tests/maskFinish.test.ts`, `tests/packTear.test.ts`.

**Produces:**

```ts
type RevealStage = "idle" | "waiting" | "sealed" | "rise" | "guess" | "turn" | "shown" | "both" | "done" | "error";
interface PackReveal { stage: RevealStage; index: number; rarities: Rarity[] }
type RevealEvent =
  | { type: "open" } | { type: "ready"; rarities: Rarity[] } | { type: "fail" }
  | { type: "torn"; calm: boolean } | { type: "timeUp" } | { type: "skip" }
  | { type: "continue"; calm: boolean } | { type: "close" } | { type: "reset" };
nextReveal(state: PackReveal, event: RevealEvent): PackReveal
stageMs(state: PackReveal): number | null      // null: waits for the player or the server
isSkippable(stage: RevealStage): boolean       // rise, guess, turn

type MaskFinish = "brushed" | "glossy" | "molten";
maskFinish(color: string, rarity: Rarity): MaskFinish
sparkleGapMs(rarity: Rarity): number | null    // the longest random part of the gap; null: none
packLight(rarities: Rarity[]): Rarity          // the best one

tearAt(dx: number, packWidth: number, side: 1 | -1 | null): { progress: number; side: 1 | -1 | null }
finishesTear(progress: number): boolean
```

- [x] **Step 1: Write the failing tests.** The normal order for two masks; a slow server (nothing but `ready` or `fail` leaves `waiting`); a failure; a skip from each of the three stages; a skip or tear at any other stage changes nothing; calm goes straight to `shown`; close only from `done` or `error`; times 2300/750/1700, Mythic 3100/1300/2600, second rise 1400 for both; a tear either way, short of and past halfway, and one that turns back on itself.
- [x] **Step 2:** Run them. Expected: fail on the missing modules.
- [x] **Step 3:** Implement the three files.
- [x] **Step 4:** Run them again. Expected: pass.

### Task 2: Motion

**Files:** Create `app/lib/revealMotion.ts`. Test `tests/revealMotion.test.ts`.

**Produces:**

```ts
maskPose(stage: RevealStage, elapsedMs: number, durationMs: number | null, calm: boolean): { yaw; pitch; zoom; flood; flash }
risePose(progress: number, second: boolean): { mask: {...}; pack: {...}; shade: number }
interface Tilt { yaw; pitch; yawSpeed; pitchSpeed }
settleTilt(tilt: Tilt, dtMs: number): Tilt; dragTilt(start: Tilt, dx: number, dy: number, width: number): Tilt; nudgeTilt(tilt: Tilt, key: string): Tilt | null
limitTurn(pose, tilt): { yaw; pitch }          // never past 0.52 and 0.34 radians
```

- [x] **Step 1: Write the failing tests.** The turn never passes 30° sideways or 20° up and down, however far the drag; each stage starts where the one before ended; the turn ends facing the player, full of color; the same time at 60 and 120 steps a second swings back to within 2%; calm has no sway.
- [x] **Step 2:** Run them, implement, run again.

### Task 3: The relief

**Files:** Create `app/lib/relief/mesh.ts`, `app/lib/relief/renderer.ts`. Test `tests/reliefMesh.test.ts`.

**Produces:** `buildMesh(relief: Relief): { vertices: Float32Array; count: number; rim: Vec3[] }`; `createReliefRenderer(canvas, onLost): ReliefRenderer | null` with `setMask(mesh, shades, finish)`, `draw(pose)`, `project(point)`, `dispose()`; `loadRelief(maskId): Promise<Relief>`.

- [x] **Step 1: Write the failing tests.** Every baked mask gives a mesh; all pixels of Kakama's mouth face straight ahead; a one-step slope is marked as part of a curve and a tall step as an edge; rim points lie on pixels beside an empty one.
- [x] **Step 2:** Implement the mesh from `mask-review.html`, and the shader from it plus the demo's dark shape, rising color and settling band. The settling band follows the light rules: **light** at most, **shine** only in its core.

### Task 4: The scene and the dialog

**Files:** Create `app/hooks/usePrefersReducedMotion.ts`, `app/hooks/usePackReveal.ts`, `app/components/PackRevealScene.tsx`. Modify `app/components/PackOpeningModal.tsx`, `PackOpeningModalLazy.tsx`, `HomeClient.tsx`, `app/hooks/usePackOpening.ts`, `app/tutorial/page.tsx`, `lib/revealCopy.ts`, `app/lib/rarityStyles.ts`, `tailwind.config.ts`, `docs/UI.md`. Test `tests/revealCopy.test.ts`.

- [x] **Step 1:** `usePackReveal()` owns the state and the timers. Home and the tutorial both use it. The tutorial uses the lazy dialog, as Home does.
- [x] **Step 2:** The scene: pack and tear, "Open for me", dark shape with "Which mask is it?", turn, name and Continue, tilt by drag and arrow keys, sparkles, the still-picture version, and reduced motion.
- [x] **Step 3:** The dialog: skip by tap, Space or Enter, counting only presses that began during steps 4 to 6 and ignoring held keys. Announce the tear, then each mask once it's shown.
- [x] **Step 4:** Remove what it replaces and update `docs/UI.md`.
- [x] **Step 5:** Run `npx vitest run`, `npx tsc --noEmit`, lint and a production build.
- [x] **Step 6:** In a browser at 375×667, 375×812 and 1280×900: the whole flow by swipe, by button and by keyboard; a skip; reduced motion; no WebGL; a lost context; a slow server and a failed one; the tutorial's pack. Compare the relief facing the player with the still picture, pixel by pixel. Measure frame times.
