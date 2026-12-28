# Matoran head

A Matoran's head, one pixel per pixel, drawn from a photo of the real part. `base.png` is the head, with holes for its eyes, and `eyes.png` is the shape of those holes in white, so they can be lit from behind.

It's separate from the head that Toa and Turaga masks are worn on, in `public/head`. Its eyes sit two pixels lower than that one's, so the `maskOffsetY` heights in `lib/staticData.ts` don't fit it.

`public/matoran-head` has copies 8 times as large. After an edit, scale both up with hard edges (nearest neighbor) to 256×256 and save them there.
