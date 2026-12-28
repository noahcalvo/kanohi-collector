# Matoran head

A Matoran's head, one pixel per pixel, drawn from a photo of the real part. `base.png` is the head, with holes for its eyes, and `eyes.png` is the shape of those holes in white, so they can be lit from behind.

The player wears their masks on it. Toa and Turaga have the head in `public/head`. This one's eyes sit two pixels lower, and the `maskOffsetY` heights in `lib/staticData.ts` are for the other, so `headRaise` in `app/components/Head.tsx` moves this one up to fit.

`public/matoran-head` has copies 8 times as large. After an edit, scale both up with hard edges (nearest neighbor) to 256×256 and save them there.
