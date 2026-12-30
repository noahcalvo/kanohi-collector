# Sound

Sound effects and island music, both generated in the browser, so there are no audio files. Effects are on by default and almost always answer something the player did. Most features should be silent.

**Sounds of Mata Nui** gives one gift pack per player when music and effects are both on. Home checks the saved switches, including after the tutorial. Settings can also earn it and takes the player Home for the scene. The player tears the pack on the achievement screen or chooses “Open for me”. It never counts as a visit from the crab.

## Code

- `app/lib/sound/effects.ts`: what each effect is (`tear.ts`, `typingSounds.ts` and `wave.ts` beside it). `sound.ts`: `sound.play("name")`. `player.ts`: when it may play.
- `app/lib/ambient/`: the music. `score.ts` decides the notes, `island.ts` plays them, `player.ts` turns it on and off.
- Switches: `app/components/SoundControls.tsx`, `app/hooks/useSoundSettings.ts`. In the tutorial: `app/tutorial/useTutorialAudio.ts`.
- Award: `app/hooks/useSoundAchievement.ts`, `app/api/story/sound/route.ts`, `app/components/SoundScene.tsx`. The server saves the moment with the other [story gifts](story.md).
- Tests: `soundAchievement`, `soundEffects`, `soundPlayer`, `revealSounds`, `typingSounds`, `ambientScore`, `ambientPlayer`.

## Watch out

- Never a new `AudioContext` or an `<audio>` element.
- Never before the picture, and never for something that isn't saved.
- In D Dorian, and nothing is bigger than a Mythic.
- Sound is never the only sign of anything.

## Details

- What deserves a sound, and the four steps to add one: [Sound](../UI.md#sound)
- Why: [sound effects](../superpowers/specs/2026-12-28-sound-effects-design.md), [ambient music](../superpowers/specs/2026-12-27-ambient-music-design.md)
