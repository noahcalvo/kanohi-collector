# UX Design Doc

## Purpose

To converge one one desireable design -- The UI should feel like a premium digital collectible album, not a game HUD.

## Core Design

- Design the UI with a clean, sterile, modern collectible-game aesthetic inspired by Pokémon TCG Pocket.
- Prioritize soft gradients, light backgrounds, and high visual breathing room.
- Use rounded cards, pill-shaped buttons, subtle shadows, and low-contrast dividers.
- The interface should feel calm, airy, and polished, never dense or noisy.
- Avoid harsh borders, heavy outlines, dark themes, or saturated UI chrome.
- Typography should be simple, friendly, and highly legible, with generous line height and clear hierarchy.
- Animations should be slow, smooth, and minimal, emphasizing delight over feedback.

## Layout and Spacing

- Use large margins and generous padding throughout.
- Favor fewer elements per screen over compact efficiency.
- Center important content in floating cards with soft drop shadows.
- Treat empty space as a first-class design element, not wasted space.

## Color and Surface

- Base the UI on light neutral surfaces (off-white, very pale blue, soft gray).
- Accents should use muted pastels or gentle gradients, never pure primaries.
- Use color sparingly to highlight actions or rarity, not for structural layout.
- Backgrounds should feel frosted, airy, and slightly luminous, not flat white.

## Component Styling

UI components should appear soft and touch-friendly:
- Rounded corners (medium–large radius)
- Subtle elevation via light shadow or glow
- No visible borders unless necessary
- Buttons should feel like “floating pills,” not boxes
- Interactive states should use opacity, scale, or glow, not sharp color changes.

## Motion and Interaction

- Animations should feel gentle and reassuring, never snappy or aggressive.
- Prefer fade, slide, and scale transitions with easing curves.
- Avoid fast bounces, elastic motion, or gamey particle effects in the base UI.
- Opening a pack is an exception, because it is the moment players collect for. The player tears the pack, a dark shape rises out of it, and it turns to face them as color fills it from the chin up. A tap skips the dark shape, but never the color. Then they hold the mask: it sways slowly and tilts under a finger. The page around it stays pale.
- As the color nears the top, light comes on behind the mask in that color, more of it with rarity (`lib/revealEffects.ts`). It plays once, stays behind the mask and the words, and settles to a pale tint:
  - A new Common: a small burst of pixels, with no bloom.
  - A new Rare: a bloom across the page and a bigger burst.
  - Any Mythic: slow rays and the biggest burst.
  - A Rare duplicate: only a faint bloom, while protodermis fills its bar. A Common one gets no light.
  - A gray, black or white mask borrows the blue-green of protodermis, as its own color wouldn't show. The bloom only borrows it when the pull unlocks a new color, which plain gray never does.
- A held mask's finish comes from its color: gray is brushed metal with a soft glint, any other color is glossy plastic with a clear band of light, and Vahi is molten gold that flows. Rarity adds sparkles on the edges: none for Common, now and then for Rare, more often for Mythic. Light only moves a pixel between its color's seven shades, so a lit mask is still pixel art.
- Equipping a mask is the other exception. It should feel like clicking a plastic part into place: the mask lifts off, presses onto the head, sticks for a beat, then snaps shut and stops dead, with no bounce. It snaps only once the change is saved. If it can't be saved, the mask lowers again.
- Every head has lit eyes: pale in the middle of a red glow, with a little red light on the mask, so they show behind a red mask too. Only the parts of the eyes that a mask's holes leave open are lit; Kaukau is see-through, so both show in full. When a mask is equipped they come on at the snap, with one flicker.
- With reduced motion the pack fades out and the mask fades in, facing the player. There is no sway, sparkle, burst or rays, only the tint, but tilting still works. Equipping only fades the head and eyes in.
- The UI should feel like it’s inviting interaction, not demanding attention.

## Anti Patterns

Explicitly avoid:
- Dark themes
- High-contrast black/white layouts
- Dense grids or data-table layouts
- Sharp corners or heavy borders
- Loud gradients, neon accents, or saturated UI chrome
- Admin-dashboard or productivity-app aesthetics

## Shared vocabulary

Use these instead of writing a parallel version.

- **Buttons:** `<Button>` (`app/components/Button.tsx`), or `buttonClasses()` for a link. Variants `primary`, `secondary`, `quiet`; sizes `sm` for cards and dialogs, `md` by default, `lg` for a screen's main action. While a press is being saved, set `busy` rather than `disabled`: a disabled button loses focus.
- **Page titles:** `<PageHeader>` (`app/components/PageHeader.tsx`).
- **Rarity colors:** `RARITY_STYLES` (`app/lib/rarityStyles.ts`).
- **Player-facing names:** rarities, buffs and equipment slots come from `lib/labels.ts`, never the stored values.
- **Stacking:** six `z-*` levels from `tailwind.config.ts`, lowest first: `raised` (within page content), `popover`, `nav` (bottom bar), `screen` (full screens), `dialog`, `veil`. Plain `z-0` and `z-10` are fine for local layering inside one component.
- **Shadows:** `shadow-soft` for cards and pills, `shadow-float` for what sits above them, and `drop-shadow-art` for mask and pack art (hold it back with `useMaskReady` on mask art).
