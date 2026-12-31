# Pull requests

## Show an animation as a GIF

**When a pull request adds or changes an animation, put a GIF of it in the description.** Motion can't be judged from a diff or a still picture.

- Record the real component, not a mockup, from just before it starts until it has settled. Crop to what moves and what's around it.
- If the change is to an animation that already existed, show before and after.
- If it looks different with reduced motion, say how. That doesn't need a GIF of its own.
- Look at a few frames before you share it, and keep it under about 2 MB.
- It must not give away what players aren't meant to know yet, as the repository is public.

**Where it goes:** save it as `docs/media/<name>.gif` and commit it on the branch. In the description, link to it at that commit, so it still shows once the branch is gone:

```markdown
![The crab scurries](https://raw.githubusercontent.com/noahcalvo/kanohi-collector/<commit>/docs/media/crab-scurry.gif)
```

**How to record one without a database:** put the component on a temporary page under `app/splash/`, which needs no account, and delete the page afterwards. In headless Chrome, pause everything in `document.getAnimations()`, set each `currentTime` forward 40ms at a time, and take a screenshot at every step. Join them into a GIF with Pillow or ffmpeg at 40ms a frame, with one palette for all of them so the colors don't flicker. This gives even frames at the real speed. It doesn't work for motion driven by JavaScript or canvas, so record that in real time.
