# Head drawing

The Matoran head that masks are worn on, one pixel per pixel: `base.png` is the head, with holes for its eyes, and `eyes.png` is the shape of those holes in white. The app lights the eyes from behind.

The app uses copies 8 times as large, in `public/head`. After an edit, scale both up with hard edges (nearest neighbor) to 256×256 and save them there. If the eyes move, move every `maskOffsetY` in `lib/staticData.ts` too: 4 is one pixel.
