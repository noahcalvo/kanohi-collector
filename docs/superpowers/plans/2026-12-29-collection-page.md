# Collection Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Collection shows one large mask at a time in 3D, with everything about it, and nobody is equipped there.

**Architecture:** Pure rules decide what's found and how the mask is held. One small animator, loaded after the page, draws them with the pack's own renderer. The page is a strip, the mask and its facts.

**Tech Stack:** Next.js 14, React 18, TypeScript 5.4, Tailwind 3.4, Vitest 1.6, WebGL.

**Spec:** [`docs/superpowers/specs/2026-12-29-collection-page-design.md`](../specs/2026-12-29-collection-page-design.md)

## Global Constraints

- No new dependency. No change to the database, the API, the rules or the pack reveal.
- Nothing on the page says how many masks or colors are missing, or which.
- Mask descriptions keep today's words. New words: "9 masks found", "23 colors found", "More in the mist".
- Silent. One 3D canvas on the page.
- Reduced motion: no sway and no crossing band, but tilting works. No WebGL: the still picture.
- Commit only when Noah asks.

## Review Focus

- Masks picked quickly, before the first one's shape has loaded: the last one picked is shown (Task 2, browser).
- A mask with no copies left in the data isn't "found" (Task 1).
- A color picked while another is being saved, or that fails to save: the old color comes back, with a message (Task 3, browser).
- A swipe up that starts on the big mask scrolls the page (Task 2, browser).
- React mounts twice in development, and a lost WebGL context can't be reused: each mount gets its own canvas (Task 2, browser).

### Task 1: What the album shows

**Files:** Modify `lib/album.ts`, `lib/labels.ts`. Test `tests/album.test.ts`, `tests/labels.test.ts`.

**Produces:**
- `buildAlbum(allMasks: Mask[], collection: CollectionMask[]): Album`, with `Album = { found: CollectionMask[]; more: boolean; colorsFound: number }`
- `openingMask(found: CollectionMask[], company: CompanyMember[]): CollectionMask | null`
- `foundLine(count: number, thing: "mask" | "color"): string` and `MORE_IN_THE_MIST` in `lib/labels.ts`

- [ ] Write failing tests: order by mask id; no copies means not found; `more` only while one is missing; gray never counts and a Mythic's gold does; the result has no key that tells what's missing; `openingMask` is yours, else the first, else null; "1 mask found", "9 masks found"
- [ ] Run them and see them fail, implement, see them pass

### Task 2: A mask to hold

**Files:** Create `app/lib/heldPose.ts`, `app/lib/heldMask.ts`, `app/hooks/useDrag.ts`, `app/components/HeldMask.tsx`. Modify `lib/maskFinish.ts`, `app/lib/revealAnimator.ts`, `app/components/PackRevealScene.tsx`. Test `tests/heldPose.test.ts`, `tests/maskFinish.test.ts`.

**Produces:**
- `heldPose({ swayMs, shimmerMs, tilt, calm }): MaskPose`
- `isPale(color: string): boolean` in `lib/maskFinish.ts`, shared with the pack's animator
- `useDrag({ enabled, onStart, onMove, onEnd })`, moved unchanged out of `PackRevealScene`
- `createHeldMask(root, onReady): HeldMaskAnimator` with `show`, `grab`, `drag`, `release`, `nudge`, `dispose`
- `<HeldMask mask={CollectionMask} color={string} />`

- [ ] Write failing tests: the shimmer crosses once, from 0 to 1, and is gone after; it starts face on; it never passes the pack's turn limit; when calm nothing moves but the tilt; white and light gray are pale
- [ ] Implement, see them pass

### Task 3: The page

**Files:** Create `app/components/Mist.tsx`, `app/components/MaskThumb.tsx` (out of `CharacterView`), `app/collection/components/MaskStrip.tsx`, `MaskDetails.tsx`. Modify `CollectionClient.tsx`, `loading.tsx`, `CharacterView.tsx`, `PackRevealParts.tsx` (`RarityPill` takes any rarity).

- [ ] Build the page in the order the spec gives, with color errors shown as they are today
- [ ] Remove `Album`, `GenerationSection`, `FullCollection`, `Chevron`, `MaskCards`, `ArtCard`, and what only they used: `stays` and `LINGER_MS` in the equip motion, the popover handling in `ColorPicker` and `Sheet`
- [ ] Update `docs/spec.md` and `docs/UI.md`

### Task 4: Check it

- [ ] `npx vitest run`, `npx tsc --noEmit`, `yarn lint`: nothing worse than before
- [ ] In a browser, with a made-up player and no database: phone and desktop, keyboard, reduced motion, no WebGL, no masks, all masks, a failed color, and equipping on Home still working
