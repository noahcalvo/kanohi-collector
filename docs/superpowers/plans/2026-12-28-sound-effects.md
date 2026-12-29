# Sound Effects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Play the sounds Noah approved at the moments the design names, on by default and easy to turn off.

**Architecture:** `effects.ts` (done) says what each sound is. A player owns the setting and decides whether a sound may play now. Pure functions turn a stage of the reveal into cues, and components only pass them on. The music and the effects share their building blocks, their audio setup and the code for a remembered switch.

**Tech Stack:** Next.js 14, React 18, TypeScript 5.4, Web Audio, Tailwind 3.4, Vitest 1.6.

**Spec:** [`docs/superpowers/specs/2026-12-28-sound-effects-design.md`](../specs/2026-12-28-sound-effects-design.md)

## Global Constraints

- No new dependency, no database change, no sound files.
- The approved sounds don't change, except the tear and the equip click, as Noah asked. `yarn sounds:page` plays the same ones the app does.
- The music sounds exactly as before.
- No click for something that wasn't saved. Nothing hints at a color or a new mask before the landing.
- `tsconfig` targets ES5. Tests are `tests/*.test.ts`, Node only. Every task ends with `npx vitest run`, `npx tsc --noEmit` and lint clean.
- Commit only when Noah asks.

## Review Focus

- The audio was asleep or blocked when a sound was asked for: it's dropped, not played late in a pile (Task 1).
- The app goes to the background mid-sound: silence, and nothing left over on return (Task 1).
- A tap skips the dark shape: its hum ends, and the landing still comes with the light (Task 2).
- A card or dialog closes, or the save fails, before the mask snaps: no click (Task 2).
- A pack is earned while another is being opened: no chime over the reveal (Task 3).

## Files

| File | Job |
|---|---|
| `app/lib/storedSwitch.ts` | An on/off setting kept on the device |
| `app/lib/audioContext.ts` | Creates the audio, and says if the browser can |
| `app/lib/sound/player.ts`, `sound.ts` | Whether a sound may play now; the one player of the page |
| `app/lib/sound/tear.ts` | The tear, which follows the finger |
| `app/lib/sound/revealSounds.ts` | Which sounds a stage of the reveal has |
| `app/lib/sound/packWatch.ts` | Knows when a pack was earned with the player there |
| `app/hooks/useSoundSettings.ts` | Both settings, for the controls. Replaces `useMusic.ts` |
| `app/hooks/usePackReadySound.ts` | The chime |
| `app/hooks/useArrivalSounds.ts` | The mist and the eyes of someone who joins |
| `app/components/AppAudio.tsx` | Tells both players about taps, the background and other tabs. Replaces `AmbientMusic.tsx` |
| `app/components/SoundControls.tsx` | The Home button with its sheet, and the switches. Replaces `MusicControls.tsx` |

---

### Task 1: The player and its controls

**Produces:**

```ts
createStoredSwitch({ key, byDefault, storage }): {
  subscribe(listener): () => void; isOn(): boolean;
  /** False if it was already so. */ set(next: boolean): boolean; syncFromStorage(): boolean;
}
createSoundPlayer({ storage, createContext, loadEffects }): {
  subscribe; isOn; setOn(next); syncFromStorage(); prepare(): void; wake(): void; setHidden(hidden);
  play(name: SoundName, options?: SoundOptions): () => void;
  /** The pack is torn this far now, 0 to 1. */ tearTo(progress: number): void;
}
SOUND_KEY = "kc_sound"; IDLE_MS = 15_000; LATE_MS = 500;
// effects.ts gains tearTo(progress) and stopAll()
```

- [x] Test `storedSwitch`: each default, a stored "on" and "off", blocked storage, a change in another tab, one call to each listener per change.
- [x] Test `soundPlayer`: on by default; silent before the first tap; plays after it; off means nothing plays and what's playing stops; hidden stops everything and suspends; suspends after `IDLE_MS` without a sound or tap; a sound asked for while suspended resumes and plays; one that has waited longer than `LATE_MS` is dropped; the stop function works before and after a late start; a failed load is retried on the next tap.
- [x] Test `effects` on a fake audio context: every sound schedules only valid values and ends by itself, and every tuned note is in D Dorian.
- [x] Build both, and move the music onto `storedSwitch`, `audioContext` and `sound/nodes`. Its own tests pass unchanged. Render 60 s of it before and after with the same random numbers: they differ no more than two renders of the old code do.
- [x] `SoundButton` (label "Sound", crossed out only when both are off) opens a `<Sheet>` with `SoundSwitches`: "Music" as it reads today, and "Sound effects" with "Clicks, tears and chimes as you play". Settings shows the same switches.

### Task 2: Equipping and the reveal

**Produces:**

```ts
interface Cue { name: SoundName; options?: SoundOptions; /** Ends with its stage. */ stops?: true }
revealCues(reveal: PackReveal, item: DrawResultItem | undefined, calm: boolean): Cue[]
createRevealAnimator(root, { onTorn, onTear }: { onTorn(): void; onTear(progress: number): void })
```

| Stage | Cues |
|---|---|
| `waiting` after a swap | `packLeaves` |
| `sealed` after a swap | `packArrives` |
| `rise` | first mask: `tearOff`, and `rise` after 0.12 s for the rest of the stage. Second: `rise` from 28% of the stage. `rise` stops with the stage |
| `turn` | `flood` from 12% to 62% of the stage, the landing at 62%, `newColor` 0.55 s later (Mythic 1.1 s) |
| `shown` | if protodermis was gained: `protodermis` at 0.6 s for 0.9 s, and `levelUp` at 1.5 s on a level up. Both stop with the stage |
| `shown`, reduced motion | first mask: `tearOff`. Then the landing at 0.3 s, `newColor` after it, and `levelUp` at 1.2 s |

- [x] Test each row, that a duplicate Mythic lands as `mythic`, that gray never plays `newColor`, and that nothing before `turn` depends on the mask or its rarity except the length of the stage.
- [x] Test `tearTo`: one sound from start to end, none when a finger only takes hold or the pack closes, and quiet after a rest.
- [x] Play the cues in `PackRevealScene` when the stage changes, and pass the animator's `onTear` to `sound.tearTo`.
- [x] In `useEquipMotion`, play `snap` on the frame the mask snaps, where the phone also vibrates. A mask that wasn't saved never gets there, and neither does a card that has gone.

### Task 3: The other moments

- [x] `usePackReadySound(packs: number, busy: boolean): () => void`: plays `packReady` when `packs` goes up after the countdown ran out, unless `busy` (a pack is open or a scene is playing). Returns what to call when it runs out. Test the rule in `createPackWatch(packs)`.
- [x] `PackScope`: `found` for each newly found mask, 0.18 s apart if both come at once.
- [x] `SceneDialog`: `mist` at once and `eyes` at 2.97 s, as the picture does. A press that ends the motion before then stops both and plays `eyes`. Reduced motion: only `eyes`, at 0.3 s. All stop when the scene closes.
- [x] Tutorial: `newRare` once a claimed starter mask is saved.

### Task 4: Guidance and checks

- [x] `docs/UI.md`: a Sound section. `.github/copilot-instructions.md`: a line under the UX style. A short new `CLAUDE.md` that points to both. README: the feature line and `yarn sounds:page`.
- [x] In the running app on a throwaway database, record which sounds play and when: a full pack, a skip, a swap, equipping in all three places, a failed equip, an earned pack, someone joining, the starter mask, reduced motion, both controls, a reload with sound off. No console errors.
