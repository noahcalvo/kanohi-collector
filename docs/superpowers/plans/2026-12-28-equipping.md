# Equipping Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Putting a mask on clicks: it presses onto the head, catches, snaps shut and stops dead, and the eyes light up.

**Architecture:** One pure function turns "when it started, what the server answered and when" into a pose, so a mask that wasn't saved can't reach the snap. A hook runs the save and draws that pose each frame on the card the player pressed. Every head in the app shares one drawing with the bright eyes.

**Tech Stack:** Next.js 14, React 18, TypeScript 5.4, Tailwind 3.4, Vitest 1.6.

**Spec:** [`docs/superpowers/specs/2026-12-28-mask-art-and-reveal-design.md`](../specs/2026-12-28-mask-art-and-reveal-design.md), Part 3 and Limits. Motion numbers come from `wear` in its `demo.html`.

## Global Constraints

- No new dependency. No database, odds or stored-value change.
- The snap never plays for something that wasn't saved, or that may not have been.
- Raise 750 ms, press 190, catch 110, shut 34, knock 86. The knock doesn't swing back.
- Reduced motion: the head and eyes fade in. Nothing moves, no band of light, no vibration.
- Unequipping has no animation.
- `tsconfig` targets ES5. Tests are `tests/*.test.ts`, Node only, relative imports. Every task ends with `npx vitest run` and `npx tsc --noEmit` clean.
- Commit only when Noah asks.

## Calls made here

- **Still picture, not the relief.** The mask faces the player the whole time, where the relief matches the still picture pixel for pixel. So nothing extra loads, and any number of cards can play it.
- **The card that was pressed plays it**, not every card with that mask. A pack can hold the same mask twice.
- **Masks sit at their worn height on the final pack cards**, as they already do in the Collection, so the head can rise into place without the mask shifting.
- **Offsets become a share of the picture.** They were fixed pixels, right only at 128 px. Cards are 112 px on a phone and 80 px in the slot picker.

## Review Focus

- The server answers before the raise ends, long after it, or never: the snap waits for both, and nothing hangs (Task 1).
- The save fails after the color was saved, or the player declines the lost packs question: the mask lowers and the head goes (Tasks 1 and 3).
- The mask is already on a head and the player changes its slot: the head stays, and a failure puts the mask back on it (Task 1).
- The slot badge and button must not say "equipped" before the snap (Task 3).
- The page goes to the background halfway: it ends in the right state, with no late vibration (Tasks 1 and 2).

## Files

| File | Job |
|---|---|
| `app/lib/equipMotion.ts` | Where the head, mask, eyes and light are at a moment |
| `app/hooks/useEquipMotion.ts` | Runs the save and draws the pose each frame |
| `app/components/Head.tsx` | The head, its glowing eyes, and their light on a mask |
| `app/components/HeroImage.tsx` | A mask, on a head or not; takes a motion to play |
| `app/hooks/useEquipMask.ts` | Says whether the equip was saved |
| `app/components/ArtCard.tsx` | Can hold its details panel closed |
| `app/components/MaskCards.tsx`, `PackRevealCard.tsx`, `PackOpeningModal.tsx`, `HomeClient.tsx`, `EquipMaskPopup.tsx` | Use the above |
| `lib/engine.ts`, `lib/packs/replay.ts` | Pack results carry each mask's height on the head |

---

### Task 1: The motion

**Files:** Create `app/lib/equipMotion.ts`, `tests/equipMotion.test.ts`.

**Produces:**

```ts
interface EquipRun { startedAt: number; answer: { at: number; saved: boolean } | null; leaveAt: number | null; wasOn: boolean; calm: boolean }
interface EquipPose { head: number; headY: number; maskY: number; scale: number; eyes: number; band: number }
interface EquipFrame { pose: EquipPose; moving: boolean; snapped: boolean; over: boolean }
equipFrame(run: EquipRun, now: number): EquipFrame
isOnHead(run: EquipRun, now: number): boolean
snapAt(run: EquipRun): number | null   // when it lets go and starts to shut, null unless saved
const REST: EquipPose, WORN: EquipPose, LINGER_MS = 1200 // from the snap until the head leaves a Collection card
```

- [x] Write tests: raise ends at 750 ms with the mask at scale 1.13 and 4% up; it holds there without moving until an answer; `snapAt` is 300 ms after the later of the raise's end and the answer; between press and shut the mask only gets smaller and never goes below 1; the eyes are 0 before the snap, dip once, then stay 1; the knock only ever pushes down and is gone 120 ms after the catch; a failed save never gives `snapped`, lights the eyes or passes scale 1.13, and ends at `REST` (or `WORN` if it was on); `leaveAt` ends at `REST` and `over`; calm never moves anything.
- [x] Run `npx vitest run tests/equipMotion.test.ts`; expect it to fail on the missing module.
- [x] Implement, then run it again; expect a pass.

### Task 2: Heads that glow, and a mask that can be put on

**Files:** Create `app/components/Head.tsx`, `app/hooks/useEquipMotion.ts`. Modify `HeroImage.tsx`, `NakedHead.tsx`, `EquipMaskPopup.tsx`, `lib/engine.ts`, `lib/packs/replay.ts`. Test `tests/engine.test.ts`, `tests/maskCatalogue.test.ts`.

**Produces:**

```ts
useEquipMotion(args: { stays: boolean }): { motion: EquipMotion; play(save: () => Promise<boolean>): Promise<boolean>; leave(): void; playing: boolean; waiting: boolean }
// waiting: from the press until the snap, or until the save fails
<HeroImage … motion={motion} />
```

- [x] Test that every mask has a height on the head, and that a fresh pack and its replay both carry it.
- [x] `Head` draws eyes as the demo does: `#ffd8c4` to `#ff8a6b`, a red glow around them, and red light on the mask. The demo's blended light can't show on pale masks, so a thin red halo is drawn as well. `HeroImage` and `NakedHead` both use it.
- [x] `HeroImage` applies the offset as a share of its box. The slot picker passes the whole offset.
- [x] The hook draws frames only while something moves, vibrates for 12 ms at the snap if it's no more than 200 ms late, and draws the band of light in whole pixels of the 32 by 32 art.

### Task 3: Use it

**Files:** Modify `useEquipMask.ts`, `ArtCard.tsx`, `MaskCards.tsx`, `PackRevealCard.tsx`, `PackOpeningModal.tsx`, `HomeClient.tsx`, `CollectionClient.tsx`, `docs/UI.md`.

- [x] `equip` resolves to whether the server confirmed it, as soon as it does. The refresh goes on after that, and `equipping` still lasts until it's done.
- [x] Collection: plays on the card, holds its panel closed until the pointer next moves, keeps the old badge and "Equipping…" until the snap, and the head leaves a second later.
- [x] Final pack cards: the head stays while the mask is really equipped, and leaves when another takes its slot. The button then reads "Change slot", and a screen reader hears that the mask is equipped.
- [x] `docs/UI.md`: add the snap to the motion exceptions, and the glowing eyes.
- [x] In a browser with pretend data, at 375×812 and 1280×900: both screens; a slow, a failed and a declined save; keyboard only; reduced motion; all 13 masks on heads at all sizes.
