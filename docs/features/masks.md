# Masks and the Collection

Thirteen masks: six Common, six Rare, and Vahi, the one Mythic. Each is found in several colors and levels up from duplicates. The Collection is for looking and reading. Nobody is equipped there.

## Code

- `lib/staticData.ts`: the catalogue. `lib/colors.ts`: the seven shades of each color. `lib/maskColors.ts`: which colors a player can pick.
- `lib/levelGain.ts`, and the level rules in `lib/draw.ts` and `lib/constants.ts`.
- `lib/favoriteWords.ts`: what the Collection says about favorites. The rules are in `lib/favorites.ts`, see [packs](packs.md).
- `lib/album.ts`: what the Collection shows. Page: `app/collection/`.
- Drawing a mask: `<ColoredMask>`, `<MaskThumb>` for rows, `<HeldMask>` for the big one in 3D.
- Art: `art/masks/`, turned into `public/masks` by `yarn masks:bake`.
- Tests: `maskCatalogue`, `maskColors`, `maskArt`, `album`, `maskStrip`, `favoriteControl`, `levelGain`, `colors`.

## Watch out

- Gray is stored as `standard` and has to be found like any other color. Masks from before that rule keep theirs (`legacy_gray`).
- Stored color and rarity names never change and are never shown. Players see `lib/labels.ts`.
- The Collection never says how many masks or colors are missing, or which.
- Picking a color there changes the display, not what anyone wears.
- Pictures in `public/masks` are generated: edit the drawing, never the output.

## Details

- [Collection page](../spec.md#4-collection-page), [levels](../spec.md#duplicate--protodermis--leveling-rules--formulas), [`user_masks`](../spec.md#user_masks-one-row-per-user-mask)
- [Editing a mask](../../art/masks/README.md)
- Why: [Collection](../superpowers/specs/2026-12-29-collection-page-design.md), [color dots](../superpowers/specs/2026-12-29-collection-color-dots-design.md), [mask art](../superpowers/specs/2026-12-28-mask-art-and-reveal-design.md), part 1
