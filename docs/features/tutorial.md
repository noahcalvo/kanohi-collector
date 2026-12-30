# Tutorial

The first run. Four black slides tell the legend, you wake on the beach, find six masks and claim one. It brings its Toa, a starter pack follows, and its Turaga arrives. Words come first, typed out, and everything else waits for them.

## Code

- `lib/tutorial/stepEngine.ts`: which step comes next, pure. `service.ts` and `server.ts`: saving it. Routes in `app/api/tutorial/`.
- `lib/tutorial/copy.ts`: the slides. `slides.ts`: what comes at one press. `starterMasks.ts`: the six to choose from.
- Page: `app/tutorial/`. The walk and the first friend: `app/components/WalkIn.tsx`, `FirstFriend.tsx`.
- Typing: `app/hooks/useTyping.ts`, `app/lib/typing.ts`, `app/lib/pace.ts`.
- Tests: the `tutorial*` files, `typing`, `pace`, `islandStart`, `firstVisit.db`.

## Watch out

- A press fast forwards the words and never skips any.
- The prologue is the only dark place in the game. Nothing else may be dark because of it.
- Nothing sounds but the typewriter until the beach.
- Lessons aren't part of it: they come later, on the pages they're about. See [story](story.md).
- The slides are approved text. See [story](story.md#watch-out).

## Details

- [Onboarding](../spec.md#1-onboarding-first-run)
- [The prologue](../UI.md#the-prologue), [words first](../UI.md#words-first), [sound in the tutorial](../UI.md#sound)
- Why: [the arrivals](../superpowers/specs/2026-12-28-toa-turaga-chronicle-design.md#step-1-the-arrivals)
