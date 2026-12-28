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
- Opening a pack is the one exception, because it is the moment players collect for. The pack shakes twice and then lifts open, and each mask gets effects that grow with rarity (`lib/revealEffects.ts`):
  - A new Common: its color blooms across the page, with a small burst of pixels.
  - A new Rare: its dark shape comes first and flashes into color, with a bigger burst.
  - Any Mythic: the same, with slow rays and the biggest burst.
  - Any other duplicate: only a faint bloom, while protodermis fills its bar.
  - A gray, black or white mask borrows the blue-green of protodermis, as its own color wouldn't show.
  - Each effect plays once, stays behind the mask and the words, and settles to a pale tint. Reduced motion gets plain fades and the tint.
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
