# Mask drawings

Each mask has two small drawings, one pixel per pixel of the mask. Edit them in any pixel editor, then run:

```bash
yarn masks:bake
```

That makes the pictures in `public/masks`, one per color. Commit both.

**`<id>-tone.png`** is the mask itself, in exactly seven grays:

| Gray | Hex | Use |
|---|---|---|
| 0 | `#000000` | drawn lines, deep holes |
| 48 | `#303030` | deep |
| 96 | `#606060` | dark |
| 136 | `#888888` | shade |
| 184 | `#b8b8b8` | the main paint |
| 224 | `#e0e0e0` | light |
| 255 | `#ffffff` | shine |

Light comes from the upper right. Leave holes fully transparent, and turn off soft brushes: the script stops at any other gray and says where it is.

**`<id>-depth.png`** says how far each pixel stands out: lighter is closer to you. Each step of 7 is half a pixel, so 0 is the back and 238 is 17 pixels forward. It has to cover the same pixels as the tone drawing.

The seven shades of each color are in `lib/colors.ts`. Mask ids are in `lib/staticData.ts`.
