# Color dots and even rows in the Collection: design

**Status:** approved by Noah on 2026-12-29. It changes the strip in the [Collection page design](2026-12-29-collection-page-design.md) and nothing else on that page.

## Why

- The strip shows each mask in one color, so most of what a player has found can't be seen. With 13 masks and 41 colors found, it looks mostly gray.
- On a wide screen 12 masks fit in a row and there are 13, so a full collection leaves Vahi alone on the second row.

It serves **Playfulness** (your finds are there to enjoy) and **Tranquility** (the page stays calm, with nothing to manage).

## What the player sees

```
 [Hau]    [Miru]   [Kaukau]  [Kakama]  ...  7
Level 1   Level 1  Level 1   Level 1
 ● ● ●     ● ●      ●        ● ● ● ●
      [Huna]   [Rau]    [Ruru]   ...  [Vahi]  6
```

- **Dots:** under each mask's level, one small dot for every color it's been found in. They're in the same order as the colors under the big mask, gray first. A mask found in one color has one dot, Vahi's being gold.
- **Nothing about what's missing:** no empty dots, no count, no total.
- **Even rows:** on a wide screen, masks that don't fit in one row are shared evenly between rows, so 13 are 7 and 6. The silhouette for masks not found yet counts as one of them. A phone keeps its single row that scrolls sideways.
- **The mask itself** still shows the color the player chose for it.

## Approaches

| Approach | Trade-off |
|---|---|
| **Even rows with color dots** (Noah's pick) | Every find at a glance on a calm page. The dots sum up the masks rather than picture them. |
| Every mask in every color | Shows everything, but it's about 86 pictures when complete and pushes the big mask far down |
| Masks beside the big one | Uses a wide screen better, but phones still need the strip, and it doesn't show colors by itself |

## Claude's calls, for Noah to change

- The dots are only for looking. Tapping one picks its mask, like tapping anywhere else on it, and colors are still changed under the big mask.
- The dot for the color on show isn't marked. The mask above already shows it.
- Dots are about 6px, so the most a mask can have, 8, fit on one line under it.
- White and the light grays get a thin slate edge, so they can be seen on the pale page.
- Dots are still and silent. No new sound.
- The dots are only in the Collection, not in the small rows on Home.

## Not included

- Any change to the database, the API, the rules, or how a color is chosen and saved.
- Renaming `equipped_color`, though nothing is equipped by it any more.

## Building it

- The colors come from `selectableColors` (`lib/maskColors.ts`) and their paint from `colorToHex` (`lib/colors.ts`). No new palette.
- `<MaskThumb>` can take the colors to show as dots. Without them it looks as it does today.
- Screen readers skip the dots and hear the colors in the mask's name instead: "Hau, level 1, found in gray, red and blue".
- The loading page keeps room for the dots, so nothing jumps.
- `docs/spec.md` (Collection page) and `docs/UI.md` (`<MaskThumb>`) change with it.
- Checked in a browser at phone, tablet and desktop size, with few masks, with 12, and with all 13.
