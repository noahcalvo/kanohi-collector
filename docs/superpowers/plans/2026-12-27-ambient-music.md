# Ambient Music Implementation Plan

**Goal:** Optional, generated "mysterious island" background music.

**Architecture:** A pure score decides what sounds when. An island engine turns
those events into Web Audio nodes. A player owns the on/off state, the browser's
autoplay rule and background pausing. The controls only talk to the player.

**Spec:** `docs/superpowers/specs/2026-12-27-ambient-music-design.md`

## Global constraints

- No new dependencies and no audio files.
- The engine is loaded with a dynamic import, only once music is turned on.
- The `AudioContext` is created inside the tap itself, before that import, or iOS
  Safari keeps it silent.

## Tasks

1. **Score** (`app/lib/ambient/score.ts`, `tests/ambientScore.test.ts`):
   `createScore(random)` returns `{ eventsUntil(time) }`. Tests: every pitch is in
   D Dorian, waves are 10 to 14 seconds apart, the result doesn't depend on how
   far ahead it is asked, phrases have silence between them.
2. **Player** (`app/lib/ambient/player.ts`, `tests/ambientPlayer.test.ts`):
   `createMusicPlayer(deps)` returns `{ subscribe, isOn, setOn, wake, setHidden, syncFromStorage }`.
3. **Engine** (`app/lib/ambient/island.ts`): `createIsland(context, random)` returns
   `{ play, pause, schedule }`. Works with an `OfflineAudioContext`, so its output
   can be measured.
4. **Controls** (`app/lib/ambient/music.ts`, `app/hooks/useMusic.ts`,
   `app/components/MusicControls.tsx`): the speaker button on Home, the switch in
   Settings, and the listeners in the layout.
5. **Verify**: measure a rendered minute or more, then use the running app.

## Review focus (each has a test in task 2)

- Turned off while the engine is still loading: it must stay silent.
- Off and on again within the fade: it must keep playing.
- Storage blocked (private browsing): the controls still work for the visit.
- The engine fails to load: the next tap tries again.
- Music on from an earlier visit: nothing is created before the first tap.
