# Audit Fixes (batch 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the audit: correct the wrong numbers, fix the remaining bugs, remove UX friction, standardize values, and bring every screen in line with `docs/UI.md`.

**Architecture:** Rules and copy go into small pure modules that are unit tested in Node. Shared UI (button, page header, labels, rarity styles, layer and shadow tokens) lands before the screens that use it. Then each screen is reworked on its own: Collection, Home, tutorial, pack opening, splash.

**Tech Stack:** Next.js 14 App Router, TypeScript 5.4, Tailwind 3.4, framer-motion, Vitest 1.6.

**Spec:** "Audit findings" below, with `docs/UI.md` as the design authority.

## Audit findings covered

- **Numbers:** Turaga buffs shown at full strength; cooldown savings overstated; buff caps ignored; Vahi's max level is 3 in the UI and 15 in the engine.
- **Display:** empty slots are blank; gray progress rings never draw; slot picker says "Matoran"; masks sort 10, 11, 12, 7; podium spills out on phones.
- **Behaviour:** Space dismisses the pack reveal; countdown drifts; Home pack storage goes stale after equipping; Matatu can't drop in white.
- **Friction:** no names on collection cards; no unequip; no way back to gray; colour picks lost; no scroll hint on phones; first reveal shows before its art loads; nav links unnamed on phones; starter masks not keyboard-selectable; Friends placeholder in the main nav.
- **Unstandardized:** pack timer, rarity colours, page titles, buttons, z-index, shadows, colour map, level constants, raw labels, typos.
- **Design:** dark tutorial and pack opening; splash; loud motion; HUD-like Home; dashboard-like stats.
- **Cleanup:** unused `lib/store.ts`, unused CSS, 24MB of GIFs and mask drafts served from `public/`.

## Global Constraints

- No new dependencies. No Prisma schema change. Never delete player rows. Stored values never change: pack id `free_daily_v1`, colour key `perriwinkle`, buff type names.
- `docs/UI.md`: "The UI should feel like a premium digital collectible album, not a game HUD." Light neutral surfaces, muted pastels, pill buttons, soft shadows, slow fade/slide/scale. No dark themes, heavy borders, saturated chrome, bounces or particle effects.
- Text must stay legible on light surfaces: body text `slate-600` or darker, small labels `slate-500` or darker.
- Interactive elements are real `<button>`/`<a>` elements with an accessible name and a visible focus ring. Respect `prefers-reduced-motion`.
- Small, typed, composable code; pure helpers; no silent catches; never trust client input.
- Tests live in `tests/*.test.ts` (Node environment, no DOM). Vitest has no `@/` alias, so tests and every module they reach use relative imports. Screens are checked in a browser by the controller.
- Lint changed files: `npx eslint --no-eslintrc -c .eslintrc.json --ext .ts,.tsx <files>` (two `import/order` errors in `tests/engine.test.ts` are old).
- Every task ends with `npx vitest run` and `npx tsc --noEmit` clean.
- Never read or copy any `.env` file. Never connect to a real database.
- Stage only files the task needs.

## Review Focus

- A mask equipped as Turaga whose halved storage bonus rounds down to nothing: say it needs levelling, don't show "+0" (Task 1).
- A countdown reaching zero twice in a row with the same server value: it must restart, not stick on "Ready now" (Task 2).
- Mask art that never loads: the reveal must continue after a short wait (Task 2).
- Unequipping a storage mask while over the smaller cap: the existing "you'll lose packs" confirmation still appears (Task 4).
- A Mythic mask: only its original colour is offered, never gray (Task 4).

---

### Task 1: Correct numbers, catalogue and timer values

**Files:** Modify `lib/constants.ts`, `lib/clientConstants.ts`, `lib/buffs.ts`, `lib/staticData.ts`, `lib/engine.ts`, `lib/tutorial/copy.ts`, `app/components/MaskCards.tsx`, `app/collection/components/CollectionClient.tsx`, `app/collection/components/FullCollection.tsx`, `app/components/HomeClient.tsx`, `.env.example`, `docs/spec.md`. Create `lib/maskOrder.ts`. Test: `tests/maskPowers.test.ts`, `tests/maskCatalogue.test.ts`.

**Interfaces — produces:**
- `lib/constants.ts`: `SLOT_BUFF_MULTIPLIER: Record<EquipSlot, number>` = `{ TOA: 1, TURAGA: 0.5, NONE: 0 }`, used by `lib/buffs.ts`.
- `lib/clientConstants.ts`: `buffPercent(slot)` returns `"100% power"` / `"50% power"` / `""`; `computeMaskBuffValue(baseValue, level, slot?: EquipSlot)` applies the slot multiplier, treating `NONE`/omitted as full strength (what it would give as Toa). `LEVEL_BASE`, `MAX_LEVEL_BY_RARITY`, `PACK_UNITS_PER_PACK` are re-exported from `./constants`, not redefined.
- `lib/maskOrder.ts`: `compareMaskIds(a: string, b: string): number` (numeric order).

- [ ] **Step 1: Failing tests**
  - Turaga: `computeMaskBuffValue(0.02, 1, "TURAGA")` is `0.01`; `"TOA"`, `"NONE"` and omitted give `0.02`.
  - Cooldown matches the engine, where time is divided by `1 + bonus`: with the 6h default, `formatBuffValue("CD_REDUCTION", 0.5)` is `"-2.0h cooldown"`.
  - Caps: `formatBuffValue("RARITY_ODDS", 0.5)` starts with `"+20.0%"` (`PACK_LUCK_CAP`); `CD_REDUCTION` caps at `PACK_CD_CAP`; `COLOR_VARIANTS` at `COLOR_BUFF_CAP`.
  - `formatBuffValue("PACK_STACKING", 0.25)` is the existing "Level this mask…" text.
  - Catalogue: every mask's `max_level` equals `MAX_LEVEL_BY_RARITY[base_rarity]`; every non-Mythic mask's `original_color` is in `getAvailableColors(base_rarity, generation, original_color)`; that list has no duplicates and Huna's is unchanged.
  - `["10","7","12","1"].sort(compareMaskIds)` is `["1","7","10","12"]`; `mePayload` returns the collection in that order.
- [ ] **Step 2: Run them, see them fail.**
- [ ] **Step 3: Implement.** Vahi's `max_level` is 3 (`docs/spec.md`). `getAvailableColors` appends the original colour when the palette lacks it. Pass the equipped slot to `computeMaskBuffValue` on both card types. Every `mask_id.localeCompare` sort uses `compareMaskIds`..
- [ ] **Step 4: Copy and docs.** Kapaka → Kopaka, Telekenisis → Telekinesis, Wenua → Whenua. The pack timer is 6 hours: `.env.example` says 6h and `PACK_UNIT_SECONDS=4320`; `docs/spec.md` says 6 hours (21600 seconds, 4320 per unit) wherever it said 24. The pack's display name becomes "Mask Pack".
- [ ] **Step 5: Full tests, tsc, lint. Commit.**

### Task 2: Pack timer and opening behaviour

**Files:** Create `lib/countdown.ts`, `app/lib/interactiveTarget.ts`, `app/lib/preloadImages.ts`. Modify `app/components/TimeToReadyCountdown.tsx`, `app/components/HomeClient.tsx`, `app/components/PackOpeningModal.tsx`, `app/components/ArtCard.tsx`, `app/tutorial/components/TutorialSlideshow.tsx`, `app/tutorial/page.tsx`, `app/hooks/usePackOpening.ts`, `app/components/{HeroImage,ColoredMask,ColoredMaskWithGlow}.tsx`. Test: `tests/countdown.test.ts`, `tests/preloadImages.test.ts`.

**Interfaces — produces:**
- `lib/countdown.ts`: `secondsUntil(endsAtMs: number, nowMs: number): number` (rounded up, never negative); `formatCountdown(seconds: number): string` → `"5h 42m"`, `"42m 10s"`, `"9s"`.
- `app/lib/interactiveTarget.ts`: `isInteractiveTarget(target: EventTarget | null): boolean`, replacing the copies in `ArtCard` and `TutorialSlideshow`.
- `app/lib/preloadImages.ts`: `preloadImages(urls: string[], opts?: { timeoutMs?: number; load?: (url: string) => Promise<void> }): Promise<void>`; resolves when all have settled or after `timeoutMs` (default 1500), never rejects. `maskImageUrl(maskId: string): string` → `/masks/<id>.png`, used by all mask components.
- `TimeToReadyCountdown` props: `{ seconds: number; syncKey: unknown; onReady?: () => void }`.

- [ ] **Step 1: Failing tests** for the examples above, plus: a load that rejects still resolves; a load that never settles resolves at the timeout (fake timers); duplicate URLs load once.
- [ ] **Step 2: Implement helpers.**
- [ ] **Step 3: Countdown.** Work from an end time: on each `syncKey` change set `endsAt = Date.now() + seconds * 1000` and allow `onReady` again; recompute every second and on `visibilitychange`. `HomeClient` passes the status object as `syncKey`. A server reply of 0 must not cause a refresh loop. First render uses `seconds` so server and client markup match.
- [ ] **Step 4: Keyboard.** In the pack dialog, Space only advances the two reveal stages. It never closes the dialog or opens the next pack, and does nothing special when `isInteractiveTarget(e.target)`. Escape still closes. In the tutorial slideshow, Space/Enter/arrows are ignored on interactive targets.
- [ ] **Step 5: Reveal art.** Both pack-opening flows (`usePackOpening`, `app/tutorial/page.tsx`) await `preloadImages` for the drawn masks before setting results. Every `next/image` that shows `/masks/*.png` is `unoptimized`, so the image and the CSS mask share one download.
- [ ] **Step 6: Storage.** After an equip on Home, refresh both the player and the pack status.
- [ ] **Step 7: Full tests, tsc, lint. Commit.**

### Task 3: Shared UI vocabulary

**Files:** Create `lib/labels.ts`, `app/lib/rarityStyles.ts`, `app/components/Button.tsx`, `app/components/PageHeader.tsx`. Modify `tailwind.config.ts`, `app/globals.css`, `app/layout.tsx`, `app/manifest.ts`, `app/components/{NakedHead,EquipMaskPopup,BottomNav,Header,MaskCards,ArtCard,EquippedCard}.tsx`, `app/collection/layout.tsx`, `app/collection/components/GenerationSection.tsx`, `app/friends/page.tsx`, `app/settings/page.tsx`, `app/components/SignOutButton.tsx`. Test: `tests/labels.test.ts`, `tests/sharedStyles.test.ts`.

**Interfaces — produces:**
- `lib/labels.ts`: `RARITY_LABELS` (Common, Rare, Mythic), `SLOT_LABELS` (`TOA: "Toa"`, `TURAGA: "Turaga"`, `NONE: "Not equipped"`), `BUFF_LABELS: Record<BuffType, string>` (Rarity odds, Pack timer, Protodermis, Discovery, Color variants, Inspection, Friend bonus, Pack storage, Cosmetic), `TUTORIAL_STEP_LABELS: Record<TutorialStep, string>`, `colorLabel(color: string): string` (`perriwinkle` → "Periwinkle", `standard` → "Gray", `light gray` → "Light gray").
- `app/lib/rarityStyles.ts`: `RARITY_STYLES: Record<Rarity, { badge: string; glow: string }>` for light surfaces: Common slate, Rare sky, Mythic amber.
- `Button.tsx`: `Button` (native button props plus `variant?: "primary" | "secondary" | "quiet"`, `size?: "sm" | "md" | "lg"`, default `type="button"`) and `buttonClasses({ variant, size })` for links. Built on `.button-primary` / `.button-secondary` plus a new `.button-quiet` in the same `@layer components`.
- `PageHeader.tsx`: `PageHeader({ title, children? })`, one size (`text-4xl md:text-5xl font-voya-nui`), used by Home, Collection, Friends and Settings. `Header.tsx` is removed if nothing needs it.
- Tailwind `zIndex`: `raised: 10`, `popover: 50`, `nav: 100`, `screen: 200`, `dialog: 300`, `veil: 400`. `boxShadow`: `soft`, `float`. `dropShadow`: `art`. Slate-tinted and light.

- [ ] **Step 1: Failing tests:** every mask's buff type, rarity and colour in `lib/staticData.ts` and every tutorial step has a label with no underscore; the examples above.
- [ ] **Step 2: Implement modules and tokens.** 
- [ ] **Step 3: Apply.** `NakedHead` gets real dimensions matching `HeroImage` (`w-28 h-28 md:w-32 md:h-32`, small `w-20 h-20 md:w-24 md:h-24`). Slot picker says "Turaga". Raw names are replaced by labels. In the files listed, one-off z-index, shadow and button classes become tokens and `Button`. The manifest's black theme and background become `#f8fafc`.
- [ ] **Step 4: Nav.** Remove Friends from the nav; the page stays at `/friends` and reads "Friends are coming later." Every nav link has `aria-label` and `aria-current="page"` when active.
- [ ] **Step 5: Full tests, tsc, lint. Commit.**

### Task 4: Collection cards

**Files:** Create `lib/maskColors.ts`. Modify `app/components/MaskCards.tsx`, `app/components/EquipMaskPopup.tsx`, `app/components/ArtCard.tsx`, `app/hooks/useEquipMask.ts`, `app/collection/components/{CollectionClient,GenerationSection}.tsx`. Test: `tests/maskColors.test.ts`, `tests/engine.test.ts`.

**Interfaces — produces:** `lib/maskColors.ts`: `selectableColors(mask: { rarity: Rarity; unlocked_colors: string[] }): string[]` — `"standard"` first then the unlocked colours without duplicates; Mythic returns its unlocked colours only.

- [ ] **Step 1: Failing tests** for `selectableColors`, plus engine tests that equipping to `NONE` clears the slot, that `setMaskColor(…, "standard")` works after another colour, and that unequipping a storage mask over the new cap still raises the 409 `PACK_STORAGE_TRIM_CONFIRM`.
- [ ] **Step 2: One colour picker.** Merge `InlineColorRow` and `ColorSelector` into one component using `selectableColors`, wrapping onto a second line, with `aria-label={colorLabel(color)}` and `aria-pressed`. Used on Home and Collection.
- [ ] **Step 3: Save picks.** Collection uses `useColorPicker`, so a pick is saved at once; its local colour state goes. Show the pick immediately while saving and show save errors in the page's notice.
- [ ] **Step 4: Names and equip state.** Each collection card shows the mask's name under its art. Unequipped: primary "Equip mask". Equipped: secondary "Change or unequip"; its popup gains a quiet "Unequip" action that calls `onEquip(maskId, "NONE")`. The badge says "Toa" or "Turaga".
- [ ] **Step 5: Phones.** Cards in the sideways row are `w-[220px]`, so the next one peeks in at 375px wide.
- [ ] **Step 6: Full tests, tsc, lint. Commit.**

### Task 5: Album instead of statistics

**Files:** Create `lib/album.ts`, `app/collection/components/Album.tsx`. Modify `app/collection/components/CollectionClient.tsx`, `app/collection/loading.tsx`. Delete `app/collection/components/CollectionStats.tsx` and `app/collection/components/CollectionStats/`. Test: `tests/album.test.ts`.

**Interfaces — produces:** `lib/album.ts`: `buildAlbum(allMasks: Mask[], collection: CollectionMask[]): AlbumPage[]`, where `AlbumPage = { rarity: Rarity; owned: number; slots: AlbumSlot[] }` and `AlbumSlot = { maskId: string; mask: CollectionMask | null }`. Pages run Mythic, Rare, Common; slots are in `compareMaskIds` order; a mask with `owned_count` 0 counts as missing.

- [ ] **Step 1: Failing tests** for order, counts, missing slots, an empty collection and no input mutation.
- [ ] **Step 2: Build `Album`:** a `.card` titled "Album" with "N of M masks found", then per rarity a label and a roomy grid (`grid-cols-3 md:grid-cols-6`). Found: art in its equipped colour, name, small dots for unlocked colours. Missing: the mask's silhouette in `slate-200` (CSS mask of `maskImageUrl`), text "Not found yet", and an accessible name that doesn't reveal which mask it is. No rings, bars, percentages or podium.
- [ ] **Step 3: Remove the statistics section** and its files; keep "Full Collection". Use one chevron component for the page's expandable sections. Match the loading skeleton to the new layout.
- [ ] **Step 4: Full tests, tsc, lint. Commit.**

### Task 6: Calmer Home

**Files:** Modify `app/components/HomeClient.tsx`, `app/components/TimeToReadyCountdown.tsx`, `app/components/EquippedCard.tsx`, `app/loading.tsx`. Create `lib/packCopy.ts`. Test: `tests/packCopy.test.ts`.

**Interfaces — produces:** `lib/packCopy.ts`: `packHeadline(stored: number): string` → `"No packs yet"`, `"1 pack ready"`, `"3 packs ready"`.

- [ ] **Step 1: Failing test, then implement.**
- [ ] **Step 2: Pack first.** One centred pack area is the page's focus: the pack art (soft `drop-shadow-art`), the headline, a real `Button` "Open pack", then one quiet line: "Next pack in 5h 42m", or when full "Storage is full. Open a pack to start earning again." No red badge, no monospace timer, no "Next pack" card, no `2 / 3` counter styling. Clicking the pack art also opens it, without a second tab stop.
- [ ] **Step 3: Order.** Errors, tutorial prompt (when unfinished), pack area, Equipped, then the guest banner. The guest banner says: "You're playing as a guest. Create an account to keep your collection on every device." An empty slot's link to Collection works by keyboard and touch.
- [ ] **Step 4: Match the loading skeleton.**
- [ ] **Step 5: Full tests, tsc, lint. Commit.**

### Task 7: Light tutorial

**Files:** Create `app/tutorial/components/TutorialPanel.tsx`. Modify `app/tutorial/page.tsx`, `app/tutorial/components/{TutorialSlideshow,ClaimGreatMaskSection,OpenStarterPackSection,CreateAccountSection}.tsx`, `lib/tutorial/copy.ts`.

**Interfaces — produces:** `TutorialPanel({ eyebrow?, title, children })`: the one floating card surface (`rounded-3xl bg-white/80 shadow-float`) used by the last two sections, replacing the repeated dark panel.

- [ ] **Step 1: Light surfaces.** Every tutorial screen uses the app's pale gradient with slate text, `Button`, and z tokens. No black, no `text-white`, no spinner on a dark veil. The leaving-to-Home veil keeps working.
- [ ] **Step 2: Starter masks are buttons** with the name shown beneath, `aria-label` "Choose <name>", visible focus and a gentle hover scale (at most 1.05). Focus returns to the chosen mask when the dialog closes. The dialog scrolls on short screens. Rarity uses `RARITY_LABELS` and `RARITY_STYLES`.
- [ ] **Step 3: Slideshow controls.** Real "Back" and "Continue" buttons replace the pulsing "Click to continue"; tap, swipe and keyboard still work, and one press never advances twice. The step label uses `TUTORIAL_STEP_LABELS`. Fades only, no blur.
- [ ] **Step 4: Copy.** "This pack is seeded with commons only." → "Your first pack holds two common masks." `finalCta` texts become button labels: "Learn about mask powers", "Choose your mask". The Turaga card says "Grants half of the mask's power". Inline styles in copy HTML that assume a dark background go.
- [ ] **Step 5: Full tests, tsc, lint. Commit.**

### Task 8: Luminous pack opening

**Files:** Create `app/components/PackRevealStage.tsx`. Modify `app/components/{PackOpeningModal,PackRevealCard,ProtodermisProgressBar,spotlight}.tsx`, `app/globals.css`, `tailwind.config.ts`.

**Interfaces — produces:** `PackRevealStage({ item, onAdvance })`: one mask's reveal, replacing the two copied blocks for the first and second mask.

- [ ] **Step 1: Backdrop.** The dialog, page background and theme colour while open are pale (`#f8fafc` with the app's soft gradient); text is slate. The scroller, inner centring layer, backdrop click, scroll reset on `stage` and safe-area padding stay as they are.
- [ ] **Step 2: Calm motion.** Masks arrive with a fade and slight scale over about 700ms, no overshoot. Remove the confetti, rainbow text, star rain, star burst and pulsing art and buttons. A new mask or a Mythic gets a soft still glow from `RARITY_STYLES[rarity].glow`. Reduced motion means a plain fade.
- [ ] **Step 3: Cards.** Final cards sit on `bg-white/80 shadow-float`. Badges "New mask" and "New color: Red" are pastel pills, fully visible at 375px. "Continue", "Equip mask", "Open next" and "Close" use `Button`; rarity uses the shared label and style.
- [ ] **Step 4: Remove every keyframe and class this leaves unused.**
- [ ] **Step 5: Full tests, tsc, lint. Commit.**

### Task 9: Splash and cleanup

**Files:** Modify `app/splash/page.tsx`, `app/globals.css`, `README.md`, `docs/PERFORMANCE.md`, `docs/UI.md`. Delete `lib/store.ts`. Move `public/gifs/*` to `docs/media/` and the eight mask drafts (`1-miscolored`, `12-other`, `2-light`, `6-old`, `9-no-chin`, `999`, `old new 1`, `test1`) to `docs/media/mask-drafts/`.

- [ ] **Step 1: Splash.** One Hau in red, softly floating on the pale gradient; heading "Every mask has a story."; line "Open packs, discover Kanohi, and build an album that's yours."; primary "Start collecting" → `/tutorial`; quiet "Sign in" → `/sign-in`; small line "No account needed. You can play as a guest." No box art, parallax, feature grid or engineering terms. A server component if nothing needs the client. Fits 375×667 without scrolling.
- [ ] **Step 2: Cleanup.** Confirm by search that nothing imports `lib/store.ts`, then delete it. Remove every unused class and keyframe left in `app/globals.css`. Use `git mv` for the GIFs and drafts, and update README image paths and `docs/PERFORMANCE.md`.
- [ ] **Step 3: `docs/UI.md`** gains a short "Shared vocabulary" section: `Button`, `PageHeader`, `RARITY_STYLES`, `lib/labels.ts`, the six z levels and the shadow tokens. No remaining `z-[…]`, `shadow-[…]` or hand-written pill buttons in `app/`.
- [ ] **Step 4: Full tests, tsc, lint. Commit.**
