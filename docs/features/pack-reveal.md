# Pack reveal

The one loud moment in a quiet game. The player tears the pack, a dark shape rises and turns, color fills it from the chin up, and they hold the mask in 3D. Light behind it grows with rarity. What's in the pack is decided by [packs](packs.md).

## Code

- `app/lib/packReveal.ts`: the stages and what moves between them, pure. `app/hooks/usePackReveal.ts` runs it.
- `app/components/PackOpeningModal.tsx` (dialog), `PackRevealScene.tsx` (picture), `PackRevealCard.tsx` (words and buttons).
- `app/lib/revealAnimator.ts`, `revealMotion.ts`, `packTear.ts`: movement. `app/lib/relief/`: the WebGL mask, also used by `<HeldMask>`.
- `lib/revealEffects.ts` and `lib/maskFinish.ts`: light and finish by rarity and color. `lib/revealCopy.ts`: words.
- X-ray: `app/components/PackScope.tsx`, `app/lib/scope.ts`, `app/lib/xray.ts`, `lib/lookCopy.ts`.
- Tests: `packReveal`, `revealMotion`, `revealEffects`, `packTear`, `scope`, `xray`, `revealSounds`.

## Watch out

- A tap can skip the dark shape, never the color. A press fast forwards a level-up, never skips it.
- Sound and picture never give a mask away before it lands.
- Light only moves a pixel between its color's seven shades, so a lit mask is still pixel art.
- Never more than one 3D mask on a page.
- Reduced motion has its own version of every part. Keep it working.

## Details

- [Motion and Interaction](../UI.md#motion-and-interaction), the points on opening a pack, the Akaku, light, a held mask's finish, and reduced motion
- [Sound](../UI.md#sound)
- Why: [mask art and reveal](../superpowers/specs/2026-12-28-mask-art-and-reveal-design.md), part 2
