# Collection page: design

**Status:** approved by Noah on 2026-12-29. The [mockup](2026-12-29-collection-page/mockup-one-at-a-time.html) has an invented player and the game's own 3D code. The [three layouts](2026-12-29-collection-page/mockups-layouts.html) Noah chose from are kept as they were shown.

**Changed on 2026-12-29:** gray now has to be found, like any other color. So it counts among the colors found, and a mask's colors include it only once it's been found, or if the mask is from before the change. The rule is in [the spec](../../spec.md#5-equip).

## Why

Six Toa and six Turaga can now wear masks, so Noah wants equipping to happen on Home only. The Collection becomes the place to look at masks, read about them and see how far you've come.

Today the page lists the same masks three times: cards by generation, the Album, and "Full collection". One view replaces all three.

It serves **Playfulness** (a mask is an object you turn in your fingers), **Wonder** (there's something out there) and **Tranquility** (nothing to manage).

## What Noah decided

- Nobody is equipped from the Collection.
- It shows masks, their levels, their powers and your progress.
- One mask at a time, large, in the 3D the pack reveal uses, with a shimmer.
- Masks you haven't found are one silhouette of a generic mask, with a white question mark in it. Under it, where other masks have their level, a line hints at how many are left without a number: "An island of masks to discover" (6 or more left), "Secrets remain in Mata Nui" (3 to 5) or "Something ancient is still waiting" (1 or 2). This replaced a bank of mist, and then a count, on 2026-12-29.
- No mist at a mask's colors.

## The page, from the top

1. **Progress:** "9 masks found" and "23 colors found". Gray isn't counted, since every mask can be gray.
2. **The strip:** every mask you've found, in the color you chose, with its level. They're in the usual mask order, with no gaps where one is missing. It scrolls sideways on a phone, wraps on a wide screen, and ends in the silhouette and its line, which is gone once you have them all.
3. **The mask,** large and in 3D, with its name, rarity and who wears it now.
4. **Its colors:** the ones you've found, plus gray, each a small picture with its name. Tapping one changes how the mask is displayed, not what anyone wears. Vahi only comes in gold, so it has none to pick.
5. **Its level** and protodermis bar.
6. **Its power:** what it's called, how much it gives at full power, and what that means.
7. **Its description** and who first wore it, in today's words.

The page opens on the mask you're wearing, or else the first in the strip. With no masks, today's line stays: "No masks owned yet. Open a pack to start collecting."

## How the mask moves

- It sways slowly and tilts under a finger, a mouse or the arrow keys, exactly as in the pack, with the same limit so it never looks hollow.
- A newly picked mask carries on from the angle the last one had turned to, rather than starting over (asked for by Noah on 2026-12-29, after the first build).
- **The shimmer:** a band of light crosses once when a mask or color is picked. After that the shine travels as the mask turns: a soft glint on gray, a clear band on colors, flowing gold on Vahi.
- A sideways drag tilts. An up or down swipe that starts on the mask still scrolls the page.
- It stops drawing when it's off screen or the page is hidden.
- **Reduced motion:** no sway and no crossing band. Tilting still works.
- **No 3D in the browser:** the still picture takes its place.
- **Sound:** silent. Tilting and browsing never make a sound.

This changes an earlier choice. The mask art design kept masks in the Collection still, because a touch opened their details. Now the details are always on the page. The strip and the small color pictures stay still, and masks don't act out their powers here.

## Approaches

| Layout | Trade-off |
|---|---|
| **One mask at a time** (chosen) | The biggest masks, and room for 3D. The strip is the only overview. |
| Shelf, a grid with a card per mask | A better overview, but details and colors are a tap away |
| Rows, every mask in every color | Everything at once, but small, long and dense |

For the 3D, a small new component uses the pack's renderer and motion. Reusing the pack's whole animator would bring tearing and stages along, and a second renderer would be a parallel version.

## Claude's calls, for Noah to change

- The silhouette matches no real mask, so it doesn't hint at which are missing. It can't be tapped.
- Nothing on the page says a mask has more colors to find.
- Masks change by tapping the strip, not by swiping the big one, since a sideways drag tilts it.
- Sparkles on Rares and Mythics stay special to opening a pack.
- A new mask can still be equipped right after a pack opens, as that happens on Home.
- The generation headings go, as there's only one generation.

## Not included

- New lore or toy history for masks. That needs its own design.
- Any change to the database, the API, the rules, the pack reveal, or equipping on Home.

## Building it

- `lib/album.ts` returns the masks found in order, how many are missing, and the two counts of what's found. It never says which are missing, and the page never shows how many. Tested.
- `<HeldMask>` holds the single 3D canvas and reuses `app/lib/relief/` and `app/lib/revealMotion.ts`. The 3D code loads after the page, with the still picture in its place until then. The drag handling in `PackRevealScene` moves to a shared hook.
- `<UndiscoveredMasks>` draws the silhouette and its line.
- The Collection stops using `useWear`. `Album`, `GenerationSection`, `FullCollection`, `MaskCards`, `ArtCard` and `Chevron` go, with anything only they used.
- The loading page takes the new shape.
- `docs/spec.md` (Collection page, equipping) and `docs/UI.md` (motion, shared components) change with it.
- Keyboard and screen readers: every mask and color is a button with its name, level and whether it's picked. The big mask says it can be tilted.
- Checked in a browser at phone and desktop size, with reduced motion, without WebGL and by keyboard. Smoothness on a real phone is Noah's to check.
