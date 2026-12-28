# Mask Art and Color Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** All 13 masks are cleaned up and every color looks good, on every screen that shows a mask.

**Architecture:** Each mask has two small source drawings (tone and depth). A script turns them, plus seven shades per color, into one PNG per mask and color and one relief file per mask. `ColoredMask` becomes a plain image of the right file.

**Tech Stack:** Next.js 14, TypeScript 5.4, Vitest 1.6, `vite-node` (already installed with Vitest), `pngjs` (new, development only).

**Spec:** [`docs/superpowers/specs/2026-12-28-mask-art-and-reveal-design.md`](../specs/2026-12-28-mask-art-and-reveal-design.md), Part 1. Parts 2 (opening a pack) and 3 (equipping) get their own plans.

## Global Constraints

- No new dependency ships to players. No database, odds or stored-value change; the color key `perriwinkle` keeps its spelling.
- Never delete Noah's originals: they move to `docs/media/archive/masks-original/`.
- Tones, in order: line, deep, dark, shade, body, light, shine (0 to 6). Body is 4.
- Native sizes: 32×32, except Kakama (`4`) 34×32 and Komau (`10`) 31×32. Output is 8 times that.
- Keep each outline, eyes, vents and holes. List every exception for Noah.
- **Nothing in Tasks 1 to 3 changes how the app looks. Task 4 waits for Noah to approve the art.**
- Tests are `tests/*.test.ts`, Node only, relative imports. Every task ends with `npx vitest run` and `npx tsc --noEmit` clean.
- Commit only when Noah asks.

## Review Focus

- A stored color the art doesn't know, such as an old name, odd capitals or a hex value: show gray, never a broken picture (Task 1).
- A drawing saved by a pixel editor with a slightly wrong gray or a half-transparent pixel: the script stops and names the file and pixel (Task 2).
- Someone edits a drawing and forgets to run the script: a test fails and says what to run (Task 2).
- "Not found yet" album slots: still show only the shape, and still don't say which mask it is (Task 4).
- Kaukau: still see-through everywhere, including on a head (Task 4).

## Files

| File | Job |
|---|---|
| `lib/colors.ts` | Shades for each color, and turning any stored color into a known one |
| `scripts/maskArt.ts` | Pure functions: read drawings, make images and relief data |
| `scripts/bake-masks.ts` | Runs them and writes the files |
| `art/masks/<id>-tone.png`, `<id>-depth.png`, `README.md` | Source drawings and how to edit them |
| `public/masks/<id>/<color>.png`, `relief.json` | Output, committed |
| `app/lib/preloadImages.ts`, `app/components/ColoredMask.tsx` | Show the new images |

---

### Task 1: Shades for every color

**Files:** Modify `lib/colors.ts`. Test `tests/colors.test.ts`.

**Interfaces, produces:**
- `type MaskColor` (the 14 keys of today's `COLOR_HEX_MAP`)
- `const MASK_COLORS: readonly MaskColor[]`
- `const BODY_TONE = 4`
- `const MASK_SHADES: Record<MaskColor, readonly string[]>`, seven `#rrggbb` each, darkest first
- `maskColorKey(name: string | null | undefined): MaskColor`
- `maskColorSlug(color: MaskColor): string`

`colorToHex` and `COLOR_HEX_MAP` stay unchanged until Task 4.

- [x] **Step 1: Write the failing tests**

```ts
it.each(MASK_COLORS)("%s has seven shades that get steadily lighter", (color) => {
  const light = MASK_SHADES[color].map(luminance); // 0.2126 r + 0.7152 g + 0.0722 b, 0 to 255
  expect(light).toHaveLength(7);
  for (let i = 1; i < 7; i++) expect(light[i]).toBeGreaterThan(light[i - 1]);
});
it("covers every color a mask can have", () => {
  for (const m of masks)
    for (const c of getAvailableColors(m.base_rarity, m.generation, m.original_color))
      expect(MASK_COLORS).toContain(c);
});
it("keeps the grays apart", () => {
  const body = (c: MaskColor) => luminance(MASK_SHADES[c][BODY_TONE]);
  const order = (["black", "dark gray", "standard", "light gray", "white"] as const).map(body);
  for (let i = 1; i < order.length; i++) expect(order[i] - order[i - 1]).toBeGreaterThanOrEqual(18);
});
it("reads any stored color as a known one", () => {
  expect(maskColorKey(" Light Gray ")).toBe("light gray");
  for (const odd of [null, undefined, "", "#ff0000", "teal", "constructor"])
    expect(maskColorKey(odd)).toBe("standard");
});
it("makes file names", () => expect(maskColorSlug("light gray")).toBe("light-gray"));
```

- [x] **Step 2:** Run `npx vitest run tests/colors.test.ts`. Expected: fails on the missing exports.
- [x] **Step 3:** Add the exports. Gray, red, blue, green, brown, white, black and gold use the shades in the spec's `demo.html`; pick the other six to match.
- [x] **Step 4:** Run it again. Expected: passes.

### Task 2: The image script

**Files:** Create `scripts/maskArt.ts`, `scripts/bake-masks.ts`, `art/masks/README.md`. Modify `package.json` (`"masks:bake": "vite-node scripts/bake-masks.ts"`; dev dependencies `pngjs`, `@types/pngjs`). Test `tests/maskArt.test.ts`.

**Interfaces:**
- Consumes: Task 1's exports.
- Produces:
  - `TONE_GRAYS = [0, 48, 96, 136, 184, 224, 255]`: the gray for each tone in a source drawing
  - `interface Grid { width: number; height: number; cells: (number | null)[] }`, `null` for an empty pixel
  - `readTones(png: Buffer, file: string): Grid`, `readDepth(png: Buffer, file: string): Grid`. A depth gray of `7 × n` means `n` half-pixels toward the viewer.
  - `renderMask(tones: Grid, shades: readonly string[], scale?: number): Buffer`
  - `interface Relief { width: number; height: number; tones: string[]; depth: string[] }`: one string per row, `.` for empty, one base-36 digit per pixel
  - `toRelief(tones: Grid, depth: Grid, file: string): Relief`
  - `bakeAll(artDir: string): Map<string, Buffer>`, keyed by path under `public/masks`, such as `1/light-gray.png` and `1/relief.json`

- [x] **Step 1: Write the failing tests**

```ts
it("names the file and pixel when a gray isn't one of the seven tones", () =>
  expect(() => readTones(png([[0, 50]]), "7-tone.png")).toThrow(/7-tone\.png.*x 1.*y 0.*50/));
it("refuses half-transparent pixels", () =>
  expect(() => readTones(png([[0]], { alpha: 128 }), "7-tone.png")).toThrow(/transparent/));
it("refuses tone and depth drawings that cover different pixels", () =>
  expect(() => toRelief(grid([[4, 4]]), grid([[3, null]]), "7")).toThrow(/x 1.*y 0/));
it("paints each tone in its shade, 8 times larger, and leaves holes empty", () => {
  const out = PNG.sync.read(renderMask(grid([[4, null]]), MASK_SHADES.red));
  expect([out.width, out.height]).toEqual([16, 8]);
  expect(hexAt(out, 7, 7)).toBe(MASK_SHADES.red[4]);
  expect(alphaAt(out, 8, 0)).toBe(0);
});
it("has a picture for every mask in every color", () => {
  const files = bakeAll("art/masks");
  for (const m of masks) for (const c of MASK_COLORS)
    expect(files.has(`${m.mask_id}/${maskColorSlug(c)}.png`)).toBe(true);
});
it("matches what is in public/masks (if not, run: yarn masks:bake)", () => {
  for (const [path, data] of bakeAll("art/masks"))
    expect(samePixels(readFileSync(`public/masks/${path}`), data), path).toBe(true);
});
```

`samePixels` compares decoded pixels for a PNG and text for JSON, so a different zlib can't fail the test. The last two tests fail until Task 3.

- [x] **Step 2:** Run `npx vitest run tests/maskArt.test.ts`. Expected: fails on the missing module.
- [x] **Step 3:** Implement `scripts/maskArt.ts`, then `scripts/bake-masks.ts`, which writes `bakeAll`'s files and prints how many it wrote.
- [x] **Step 4:** Run it again. Expected: the first four pass.
- [x] **Step 5:** Write `art/masks/README.md`: the seven grays, what lighter means in a depth drawing, and `yarn masks:bake`.

### Task 3: Touch up the masks, and stop for approval

**Files:** Create `art/masks/<id>-tone.png` and `<id>-depth.png` for ids 1 to 13, and the baked output.

- [x] **Step 1:** Hau: convert the approved drawing and depth from the spec's `hau-touch-up.py`.
- [x] **Step 2:** The other 12, following "Drawings" in the spec. Look at photos of the real mask first. Check each one face on, at both ends of its turn, in gray and in its original color.
- [x] **Step 3:** Run `yarn masks:bake`. Expected: `195 files` (182 pictures, 13 relief files). Run `npx vitest run`. Expected: all pass.
- [x] **Step 4:** Make the approval sheet: for each mask, the original beside the touch-up, in gray and original color, face on and at both ends of its turn, with every changed feature listed. Include all 14 colors on one mask.
- [x] **Step 5: Stop. Noah approves or asks for changes, mask by mask.**

### Task 4: Use the new art everywhere

**Files:** Modify `lib/colors.ts`, `app/lib/preloadImages.ts`, `app/components/ColoredMask.tsx`, `app/hooks/useMaskReady.ts` and its callers, `app/hooks/usePackOpening.ts`, `app/tutorial/page.tsx`, `app/collection/components/Album.tsx`, `public/tutorial/*.png`, `README.md`. Move `public/masks/*.png` to `docs/media/archive/masks-original/`. Test `tests/preloadImages.test.ts`, `tests/colors.test.ts`.

**Interfaces:**
- Consumes: Task 1's exports and Task 3's files.
- Produces: `maskImageUrl(maskId: string, color?: string | null): string`; `useMaskReady(maskId: string | null, color?: string): boolean`. `ColoredMask` keeps its props.

- [x] **Step 1: Write the failing tests**

```ts
expect(maskImageUrl("12", "light gray")).toBe("/masks/12/light-gray.png");
expect(maskImageUrl("12")).toBe("/masks/12/standard.png");
expect(maskImageUrl("12", "#ff0000")).toBe("/masks/12/standard.png");
expect(colorToHex("red")).toBe(MASK_SHADES.red[BODY_TONE]);
```

- [x] **Step 2:** Run them. Expected: fail.
- [x] **Step 3:** Change `maskImageUrl`, and make `colorToHex` return the body shade so swatches match. Remove `COLOR_HEX_MAP` and the hex helpers.
- [x] **Step 4:** Make `ColoredMask` a single image of `maskImageUrl(maskId, color)`, at 80% opacity when `transparent`. `maskShapeStyle` uses the gray image. Preload each pulled mask in its own color.
- [x] **Step 5:** Move the originals, remake the tutorial's two Hau pictures at their current sizes, and point the README at `art/masks`.
- [x] **Step 6:** Run `npx vitest run`, `npx tsc --noEmit` and `npx next build`. Expected: all clean.
- [x] **Step 7:** In a browser, at phone and desktop size, check the splash, tutorial, Home, Collection, album (found and not found) and a pack opening. Check all 13 masks on the head, and set Vahi's missing offset.
