# Mask art, pack opening and equip: design

**Status:** design approved by Noah on 2026-12-28. Art: ten masks approved; Kakama, Rau and Mahiki changed at his request, see below.
**Reference demo:** [`2026-12-28-mask-art-and-reveal/demo.html`](2026-12-28-mask-art-and-reveal/demo.html) (open it in a browser). Noah approved its look, timing and feel. Where this document and the demo disagree, this document wins. The demo's code is a throwaway: copy its numbers and shader ideas, not its structure.

## Why

Masks are what players collect, so the masks and the moment of getting one have to feel worth it. Noah wants to keep the handmade 8-bit look and the color variants, with cleaner art and a better unpacking moment inspired by Pokémon TCG Pocket. In his words: "The fun part about this is we're opening bionicle mask packs." The mask is the object. It comes out of a pack, you turn it in the light, and you put it on.

## Goals

1. All 13 masks look clean and belong to one set, and are still recognizably Noah's drawings.
2. Every color looks good, including gray, which is about 6 in 10 pulls before buffs.
3. Opening a pack is something the player does: tear it, guess the shape, watch it fill with color, tilt it.
4. A better pull looks better, before and after the reveal.
5. Equipping ends with a click you can almost feel.

## Not doing

- Cards or card frames. Noah ruled them out.
- Full 3D masks, or any view from the side, back or below. We tried a hollow helmet and it looked wrong.
- Redrawing at a higher resolution.
- Changing pull odds, rarities, colors, levels, stored values or the database.
- Sound. The app has none today.
- Tilting masks in the Collection or on Home. A touch there already opens the mask's details.
- New pack art. It may deserve the same touch-up later.

**It fails if** the masks stop looking hand-drawn, if a player can turn one far enough to see it's hollow, if every pull sparkles equally, or if opening the tenth pack feels like waiting.

## How it works today

- `ColoredMask` lays a flat color over a gray PNG with `mix-blend-mode: multiply`. That can only darken, so no mask has a highlight, black loses its detail and gold turns brown.
- `HeroImage` puts a mask on the head for equipped masks, using a per-mask vertical offset. `Album`, `SplashMask`, `ClaimGreatMaskSection`, `EquipMaskPopup` and `FullCollection` show masks too. All go through `ColoredMask`.
- The pack opens by itself once the server has answered and 900 ms have passed. Home (`usePackOpening`) and the tutorial page each run their own copy of these stages, and share `PackOpeningModal`.
- A pack holds two masks. Each gets a full-screen reveal with Continue, then both appear as cards, where a new mask has an "Equip mask" button that asks for a slot.

## Approaches

**Showing depth**

| Way | Trade-off | Outcome |
|---|---|---|
| Tilt a flat picture | Quickest, but looks like a sticker | Dropped |
| **Pixel relief: each pixel is a block with its own depth, turning about 30°** | One depth map per mask | **Noah's pick** |
| Hollow helmet built from pixels | Shows angles nobody drew | Built, rejected |
| Collectible card | Not what the game is about | Rejected |
| Hand-drawn turns | Two or more extra drawings per mask | Not chosen |

**Coloring the masks**

| Way | Trade-off | Outcome |
|---|---|---|
| Keep multiply | Can't make highlights | Dropped |
| Recolor in the browser | Every mask on a page needs its own canvas, and shows late | Dropped |
| **A script makes one image per mask and color** | 182 small files in the repo | **My call.** Noah suggested saving colored versions at the start |

I told Noah earlier that separate images wouldn't be needed. They still never have to be drawn by hand, but for the still masks across the app they're simpler and load like any other picture.

## Part 1: art and color

### Drawings

Each mask has two small source images in `art/masks/`, editable in any pixel editor:

- **Tone:** Noah's drawing at its real size (32×32; Kakama is 34×32 and Komau 31×32), using exactly seven grays: line, deep, dark, shade, body, light, shine.
- **Depth:** the same size, where lighter means closer to the viewer.

Rules for touching up each drawing:

- Start from Noah's pixels. Keep the outline, eyes, vents and holes unless something is clearly unlike the real mask. List each such change for him to accept or refuse.
- Light comes from the upper right, as in most of the originals. One clear highlight, shaded far edge, lit near edge.
- The body tone is the mask's main paint. Line is only for drawn lines and deep holes.
- Remove the specks smaller than a pixel in Kaukau, Mahiki, Komau, Ruru and Matatu.
- Depth follows the real mask: brow, mouthpiece and scopes stand out, drawn lines are grooves. Akaku is lopsided, so nothing may assume the two sides match.

Noah's notes on the first pass:

- **Kakama:** the square mouth piece is flat, in one shade and at one depth. On 2026-12-29 he added: the face slopes up to it like a pyramid with its top cut off, and the gills rise higher than the square on both sides.
- **Rau:** the layers are easy to see. Each has a lit edge with a dark line under it, and stands in front of the layer below.
- **Mahiki:** the microphone stands well out from the face. The mask is one straight cylinder: the cheeks and jaw come no further forward than the eye sockets and forehead, and the step up to the microphone is small. The stripe across the cheek is raised, and the dark line beside it comes up half as far.

The Hau is done and is the standard to match. Its steps are in [`hau-touch-up.py`](2026-12-28-mask-art-and-reveal/hau-touch-up.py).

**Noah approves the art before it goes into the app.** He gets one sheet of all 13 masks: the original beside the touch-up, in gray and in its original color, face on and at both ends of its turn.

The original PNGs move to `docs/media/archive/masks-original/`. They are never deleted.

### Colors

Each of the 14 named colors gets seven hand-picked shades, one per tone. The body shade is the color people would name; the shine is lighter than the paint. Eight sets exist in the demo: gray, red, blue, green, brown, white, black and gold. Six are still to pick: orange, periwinkle, lime, light gray, dark gray and tan. Gray, light gray, dark gray, white and black must be easy to tell apart side by side.

`lib/colors.ts` holds these shades. Color swatches and album dots use the body shade, so a swatch matches its mask. Stored color names stay as they are, including `perriwinkle`.

### Images

A script, `yarn masks:bake`, reads the drawings and shades and writes:

- `public/masks/<mask id>/<color>.png` for all 13 masks in all 14 colors, at 8 times size as today. Spaces in color names become hyphens.
- One small relief file per mask with its tones and depths, for Part 2.

The output is committed. A test fails if it's out of date. All 182 are made, even pairs that can't be pulled, so no stored color can lead to a missing picture. An unknown color shows gray, as now.

`ColoredMask` becomes a plain image of the right file. Its name and props stay, so the screens that use it don't change. Kaukau stays see-through at 80%, applied to the whole mask, in the relief too. The album's "Not found yet" shape uses the gray image. The tutorial's two Hau pictures are remade from the new art.

## Part 2: opening a pack

The numbers are the demo's. "Mythic" times apply to Vahi.

1. **Waiting.** The pack appears and rocks while the server answers. The fixed 900 ms wait goes away, because the tear now gives the moment its length.
2. **Tear.** Once the result is in, the pack says "Swipe across the pack to tear it open", with an "Open for me" button below it for anyone who can't or won't swipe. A swipe works in either direction and may start up to 44 px outside the pack. The top follows the finger. Let go past halfway and it finishes; before that, it closes again.
3. **Light.** Light spills from the tear in the color of the best mask inside: white for Common, pale blue for Rare, gold for Mythic.
4. **Rise** (2.3 s, Mythic 3.1 s). The top flies off, and the first mask comes up out of the opening as a dark shape, then moves forward as the pack drops away. "Which mask is it?" appears.
5. **Guess** (0.75 s, Mythic 1.3 s). The dark shape holds, turned a little to one side.
6. **Turn** (1.7 s, Mythic 2.6 s). It swings to face the player while color fills it from the chin up. One band of light crosses it as it settles, and the bloom, pixel burst and rays of pull request 6 start behind it.
7. **Hold it.** The name, rarity, badges and protodermis bar fade in. The mask sways slowly. Dragging tilts it up to about 30° sideways and 20° up or down, getting heavier near the limit, and it swings back when let go. Arrow keys tilt it too.
8. **Second mask.** Continue brings the open pack back up from below and the second mask rises out of it, without a second tear (rise 1.4 s, the rest as above).
9. **Both masks.** The final view keeps today's cards and buttons, with still pictures.

**Skipping.** A tap, Space or Enter during steps 4 and 5 goes straight on to step 6. The turn, its color and its band of light always play in full. The same press must not also press Continue.

**Size.** The mask is as large as in the demo: 88% of the screen's width, at most 400 px, and at most 56% of its height. On a 375×667 screen, the mask, its name and Continue are visible without scrolling.

**Screen readers** hear today's announcements, at step 7 rather than earlier, so the dark shape isn't spoiled. The tear instruction is announced too.

### How a finish is chosen

Two separate things decide how a mask looks:

| | Look | Extra |
|---|---|---|
| **Color: gray** | Brushed metal, one soft glint | |
| **Color: any other** | Glossy plastic, a clear band of light | |
| **Vahi** | Molten gold that slowly flows | |
| **Rarity: Common** | | No sparkles |
| **Rarity: Rare** | | Sparkles on the edges now and then |
| **Rarity: Mythic** | | Sparkles more often |

So a gray Hau is brushed metal that sparkles, and an orange Huna is glossy but doesn't. The glow behind the mask on its final card is for Mythic masks, and for new Rares in a newly unlocked color.

### Light

Light never blurs or blends. It moves each pixel up or down the seven shades of its color, so it stays pixel art. Facing the player with no light passing, the mask matches its still picture exactly.

A turned mask must read as one smooth curve. Noah found the demo's glare too strong: it went nearly white and drew a stripe at every pixel's edge. The rules, all working in [`mask-review.html`](2026-12-28-mask-art-and-reveal/mask-review.html), which replaces the demo as the reference for light:

- Light lifts paint to the **light** shade at most. Only the thin core of the moving streak, and highlights drawn as shine, reach the **shine** shade.
- A small step between pixels that carries on the slope around it takes its pixel's own shade, so it can't be seen. Only real edges, such as Rau's layers or Mahiki's microphone, show a side.
- Each pixel's slope is averaged with its neighbors on the same surface.
- A patch of at least 5×5 pixels at one depth is a flat plate and catches light as one piece, such as Kakama's mouth.

## Part 3: equipping

Equipping plays on the picture of the mask being equipped, wherever the player does it: the final pack view and the Collection. The slot choice comes first, as now.

1. **Raise** (0.75 s). The head rises behind the mask, and the mask lifts toward the player.
2. **Wait.** The mask stays there until the server confirms. Usually there's no visible wait.
3. **Press** (0.19 s), then **catch** (0.11 s). The mask pushes on and sticks for a beat, just short of closed.
4. **Snap** (about 0.03 s). It shuts and stops dead. Head and mask take one short knock (0.09 s) with no bounce back. Phones that support it give a tiny vibration; iPhones don't allow this from a website.
5. **Eyes.** They light at the snap, flicker once and stay on. Red light spills onto the mask, and one band of light crosses it.

If the save fails, or the player declines the "you'll lose packs" question, the mask lowers, the head sinks away, and the current error message shows. The snap never plays for something that wasn't saved.

In the pack's final view the mask stays on the head for as long as it's really equipped. If the player then puts the pack's other mask in the same slot, the first one's head fades away. In the Collection the head fades away after about a second, since masks there are shown on their own. The card's details panel stays closed while the animation plays, so it can't cover it. Unequipping has no animation.

Everywhere the app shows a mask on a head, and on the bare head, the eyes get the demo's bright glow instead of flat red, which disappears behind a red mask. Each mask's vertical offset is checked against the new art. Two gaps to fill: Vahi has no offset set, and pack results don't include one, so the pack view has to look it up.

## Limits

- **Reduced motion:** no tear movement, rise, sway, sparkles or snap. A swipe or the button makes the pack fade out, the mask fades in facing the player, and equipping is a fade with the eyes on. Everything stays usable, including tilting.
- **No WebGL, or it stops working:** the same sequence plays with the still picture. Nothing about opening a pack may depend on the relief.
- **One relief at a time.** Lists and grids always use still pictures. Phones limit how many live 3D canvases a page may have.
- **Weight:** nothing new ships to players as a dependency. The relief code loads only with the pack dialog or on the first equip. One small development-only PNG library is fine for the script.
- **Smoothness:** the reveal should run at 60 frames a second on an ordinary phone and stop drawing when nothing is moving or the page is hidden.
- **Packs are never lost or doubled.** The retry and replay behavior in `usePackOpening` stays as it is, and its tests keep passing. If the art doesn't load in time, the reveal goes on with what it has.
- **Closing** is still possible only at the end or after an error.

## What else changes

- `docs/UI.md`: its motion section allows pack opening as the one exception to calm motion. Extend it to the sway, the tilt and the equip snap, and describe the finishes. Everything else stays slow and pale.
- `README.md`: point to `art/masks` for the pixel art. The GIFs will be out of date and can be recorded again later.
- Home and the tutorial should share one set of reveal stages rather than two copies.

## Testing

- **Automatic:** every drawing uses only the seven tones, and tone and depth cover the same pixels; every mask and color has an up-to-date image; every color has seven shades that get steadily lighter; the finish for each rarity and color; the light for each pair of masks; the tear (either direction, past or short of halfway); the turn limit; the stage order, including a slow server, an error and a skip; that a failed save never snaps.
- **In a browser:** the whole flow at phone and desktop size, with reduced motion, without WebGL, by keyboard alone, and with a failed and a slow save. All 13 masks on the head.
- **By Noah on his phone:** the swipe, the tilt, smoothness and the snap. No real phone has been tried yet.

## Order of work

Each part can be released by itself:

1. **Art and color.** Improves every screen even without the rest. Stops for Noah to approve the 13 masks.
2. **Opening a pack.**
3. **Equipping.**

## Calls I made

Noah hasn't seen these, so they're the ones to check:

1. **The second mask** comes out of the same open pack, without a second tear. The demo only shows one mask.
2. **Sparkles follow rarity, not color.** In the demo a gray Hau has none. In the app it would, because it's a Rare mask.
3. **The tear's light** follows the best mask in the pack.
4. **A tap skips ahead**, past the dark shape. Noah chose to always play the color.
5. **Equipping from the Collection** plays the same snap at the size of the card.
6. **Masks in the Collection stay still.** I'd said earlier they might move when touched.

## Left to the builder

Component names and file layout, how the relief is drawn, the format of the relief file, exact shades for the six missing colors (shown on the approval sheet), and how reveal stages are shared.
