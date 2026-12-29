# Sound effects: design

**Status:** approved by Noah on 2026-12-28, after listening. Noah then asked for two changes: a smoother, sheer tear instead of small rips, and an equip click without a low beat under it and with a stronger snap into place. From two rounds of options, Noah picked the tear called "Paper into Ribbon", and asked for less climb in the smooth part of it. On 2026-12-29 Noah asked for a final tear in place of the pop that ended it, which sounded like an 808 drum, and picked "Snap off" from three. Later that day Noah asked for typing sounds in the tutorial, which had been silent: a typewriter on black, and a "blip bloop" on white. Items marked *(my call)* were decided by Claude and are Noah's to change.

## Why

Noah asked for sound where it does the most for experience and immersion: a click when equipping, sounds for opening packs and for unlocking masks and colors, and one for the pack countdown reaching zero. Also a way to make sure future features consider sound.

## Goals

- The big collecting moments feel physical. On an iPhone, which can't vibrate from a web page, the click is the only thing that makes a mask snap on.
- A player can hear what they got: duplicate, new Common, new Rare and Mythic each sound bigger than the last, and a new color is heard on its own.
- Effects sit with the island music, and work without it.

## Not doing

- Sounds for navigation, ordinary buttons, closing, errors, scrolling, tilting a mask or the ticking countdown. `docs/UI.md` asks for calm, and a sound on everything makes the big ones small.
- Volume sliders, themes, or voices for the characters.
- Reaching a closed app when a pack is ready. That needs push notifications.
- Saving the setting to the account. Like the music, it's kept per device.

**It fails if** a sound gives away a mask before the picture does, if it plays for something that wasn't saved, if the tenth pack makes a player reach for mute, or if it can't be turned off quickly.

## Approaches

| Way | Trade-off | Outcome |
|---|---|---|
| **Generated in the browser**, as the music is | Nothing to license or download, in key with the music, and can follow a finger. Simpler than real recordings | **Picked** |
| Recorded samples | A real plastic click could sound richer. Needs licensed files and a download, and each length is fixed | Dropped |

| Default | Trade-off | Outcome |
|---|---|---|
| **On from the first visit** | Relaxes the music design's rule against "sound the player didn't ask for". Almost every effect answers something the player just did | **Noah's pick** |
| Off until turned on | Keeps the rule, but few would ever hear it | Dropped |

Music stays off until it's turned on.

## The sounds

| Moment | Sound | Exactly when |
|---|---|---|
| Equipping, everywhere a mask snaps on | A crisp plastic click in two parts, with nothing low in it | The first part when the mask lets go, the second and stronger one 34 ms later as it shuts. Never if it wasn't saved |
| Tearing a pack | One long tear: it bites like heavy paper, then runs off smooth and climbs a little | For as long as it tears: louder the quicker the finger, silent while it rests or the pack closes again |
| The pack opens | A short, crisp snap of paper as the last fibers give, with nothing low in it | When the tear is complete |
| A dark shape rises | Low air and hum | For as long as the rise. Stops if the player skips it. The same for every mask |
| Color fills in | A swell that brightens | From the first color until the light comes on |
| The mask is revealed | One of four landings: duplicate, new Common, new Rare, Mythic | As the light comes on, 62% into the turn |
| A color is unlocked | High, quick chimes | About half a second after the landing, on top of it |
| Protodermis fills the bar | Bubbles that climb | With the bar, 600 ms after the mask is in |
| A level up | Four rising notes | As the bar reaches its end |
| A pack becomes ready | Two soft bowl notes | When the server confirms a pack was earned, while Home is open |
| The scope finds a mask | A clear ping, higher for the second | As it's found |
| A pack is swapped | A rush of air out to the left, another in from the right | With the two movements |
| Someone joins | Mist, then a low note as their eyes come on, then the sound of a new Rare as their name shows | With the picture, also when a press fast forwards it |
| A starter mask is claimed in the tutorial *(my call)* | The new Rare landing | Once it's saved |
| The legend is typed, white on black | Typewriter keys | With the letters, at most one every 75 ms *(my call)* |
| Words are typed on the pale pages | A wet blip for a consonant, a lower bloop for a vowel *(my call)*, in key | With the letters, at most one every 100 ms *(my call)* |

A Mythic always gets its own landing, even a duplicate, as it does with light (`lib/revealEffects.ts`).

What a sound may give away follows the picture. The light from a torn pack already hints at the best rarity inside, but the sounds before a landing are the same for every mask *(my call)*. Nothing hints at a color or at a mask being new before the landing.

All notes come from D Dorian, the scale of the island music.

## Behaviour

- On by default. Each choice is remembered on the device, and followed in other tabs.
- Browsers keep a page silent until the first tap or key press, so nothing plays before that.
- Silent while the app is in the background. On iPhones the silent switch mutes it, and it mixes with the player's own music.
- With reduced motion, sounds still play, at the moments the calmer pictures have *(my call)*. Nobody asked for silence, and a sound isn't motion. The parts with no picture (tear, rise, swell) are left out.
- **Controls** *(my call)*: Settings gets a "Sound effects" switch under "Music". The speaker button on Home, which only controls music today, opens a small sheet with both switches. Its icon is crossed out only when both are off.
- If the browser has no Web Audio, the controls are hidden, as today.

## For future features

- `docs/UI.md` gets a Sound section: when something deserves a sound, what stays silent, the rules above, and how to add one and listen to it.
- `AGENTS.md`, which every person and agent reads first, asks for the decision with every new feature and points to it.

## Limits

- The pack chime can't play on another page, in a background tab, or before the first tap of a visit.
- Whether it feels right can't be measured. Noah listens, on a phone too.

## Left to the builder

- File layout. The sounds are in `app/lib/sound/effects.ts` already (the tear has its own `tear.ts`), as they're what Noah listens to. The music should share its building blocks (`nodes.ts`) and its remembered setting instead of keeping copies.
- The sound code loads after the page, and a failed load only means silence.

## Checks

- **Tests:** the setting and its default, silence before a tap and in the background, which landing each pull gets, a tear that is one sound and not many, no click for a mask that wasn't saved, one chime per earned pack, and every note in the scale.
- **Measured:** no clipping, and each landing louder than the one below it, also without the bass a phone can't play.
- **In the running app:** every row of the table above, with reduced motion too, and both controls.
- **By Noah:** the feel, before the sounds are wired in and again in the app.
