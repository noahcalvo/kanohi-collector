# Sound

Sound effects and island music, both generated in the browser, so there are no audio files. Effects are on by default and almost always answer something the player did. Most features should be silent.

## Code

- `app/lib/sound/effects.ts`: what each effect is (`tear.ts`, `typingSounds.ts` and `wave.ts` beside it). `sound.ts`: `sound.play("name")`. `player.ts`: when it may play.
- `app/lib/ambient/`: the music. `score.ts` decides the notes, `island.ts` plays them, `player.ts` turns it on and off.
- Switches: `app/components/SoundControls.tsx`, `app/hooks/useSoundSettings.ts`. In the tutorial: `app/tutorial/useTutorialAudio.ts`.
- Tests: `soundEffects`, `soundPlayer`, `revealSounds`, `typingSounds`, `ambientScore`, `ambientPlayer`.

## Watch out

- Never a new `AudioContext` or an `<audio>` element.
- Never before the picture, and never for something that isn't saved.
- In D Dorian, and nothing is bigger than a Mythic.
- Sound is never the only sign of anything.

## Details

- What deserves a sound, and the four steps to add one: [Sound](../UI.md#sound)
- Why: [sound effects](../superpowers/specs/2026-12-28-sound-effects-design.md), [ambient music](../superpowers/specs/2026-12-27-ambient-music-design.md)
