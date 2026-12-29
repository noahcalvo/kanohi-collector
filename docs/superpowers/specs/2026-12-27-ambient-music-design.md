# Ambient music: design

## Intent

Relaxing background music with a BIONICLE feel. Asked what players should
picture when it comes on, Noah said: **mysterious island**.

## Goals

- Sounds like arriving on an unknown shore at dusk: calm, spacious, a little
  uncanny.
- Can sit under a long session without an obvious loop.
- Fits the calm, airy interface described in `docs/UI.md`.

## Non-goals

- Sound effects for packs or buttons.
- A track picker, a volume slider, or different music per page.
- Saving the choice to the player's account. It is kept per device.

## What would make it a failure

- Sound the player didn't ask for.
- Copying a melody or recording from the official soundtracks.
- Anything tense, busy or scary. Mysterious, not menacing.
- Making the app slower for players who leave music off.

## Approaches

1. **Generated in the browser with Web Audio (chosen).** Original, nothing to
   license or download, and never repeats exactly. The sounds are simpler than
   real instruments.
2. **A recorded track.** Potentially richer. Needs a track with a suitable
   licence, adds a download of a few megabytes, and loops audibly.

## The sound

| Layer | What it does |
| --- | --- |
| Ocean | Filtered noise that swells and recedes about every 10 to 14 seconds |
| Drone | Low, warm, slightly detuned notes that drift slowly between a few chords |
| Plucks | Sparse wooden and metallic notes with a long echo, in short phrases with silence between them |
| Distant call | An occasional breathy, flute-like note, far away |
| Drum | A rare, soft, low hand drum, felt more than heard |

The notes come from a minor scale with a raised sixth (D Dorian), which sounds
wistful rather than sad. There is no steady beat. Everything shares one large
reverb and stays quiet.

## Behaviour

- Music is off until the player turns it on. Since 2026-12-29 the tutorial turns it on at the beach, with a mute button in the corner, unless the player has ever chosen for themselves.
- A round speaker button sits at the right of the Home title. Settings gets a
  matching "Music" switch. Both always show the same state.
- The choice is remembered on the device. On a later visit with music on, it
  starts at the first tap or key press, because browsers block it before then.
- It keeps playing across Home, Collection, Settings, the tutorial and pack
  opening.
- It fades in over about 3 seconds and out over about 1. It pauses when the app
  is in the background and resumes on return.
- If the browser has no Web Audio, the controls are hidden.

## Left to the builder

- Exact notes, levels and timings, tuned within the table above.
- File layout. The sound code should load only once music is turned on, and the
  choice of notes and timings should be separate from playback so it can be
  tested.

## Checks

- Unit tests for note choice, timing and the remembered setting.
- In the running app: both controls, page changes, reload, and background
  pause. The audio output is measured for silence, clipping and level.
- Noah listens. Measurements can't say whether it feels like the island.
