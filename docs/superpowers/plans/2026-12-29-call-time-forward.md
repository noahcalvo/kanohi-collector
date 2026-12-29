# Call time forward Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** While you wear Vahi, Home lets you open an extra pack on the spot, one to three times every 20 hours.

**Architecture:** `time_calls` replaces `friend_bonus` in the company's added-up powers, so wearing Vahi and its level decide the uses. A pure rule compares them with the saved times of earlier calls. A new route opens the pack through the same idempotent path as the others.

**Tech Stack:** Next.js 14, TypeScript, Prisma, Vitest. Nothing new.

**Spec:** [2026-12-29-call-time-forward-design.md](../specs/2026-12-29-call-time-forward-design.md)

## Global Constraints

- No database change.
- The browser sends only a request id.
- One transaction, under the lock on the player's pack progress.
- Words are the ones in the spec's table. Nothing hints at the light or Golden Masks.

## Review Focus

- Two devices call at once with one use left: one pack, one refusal (Task 2, database test).
- The answer is lost, and Vahi is taken off before trying again: the same masks come back (Task 2, database test).
- Storage is full: it opens, and storage and timer stay as they are (Task 2).
- An Akaku's look is waiting on a stored pack: it still waits afterward (Task 2).
- The last use goes and the button leaves: focus goes to the pack area, which the dialog already falls back to (Task 3, browser).

### Task 1: The power and its rule

**Files:** create `lib/timeCalls.ts`, `tests/timeCalls.test.ts`; modify `lib/types.ts`, `lib/constants.ts`, `lib/buffs.ts`, `lib/staticData.ts`, `lib/clientConstants.ts`, `lib/labels.ts`, `lib/powers.ts`, `tests/maskPowers.test.ts`, `tests/powers.test.ts`.

**Interfaces:**
- `BuffType` `"TIME"` replaces `"FRIEND_BONUS"`; `BuffTotals.time_calls` replaces `friend_bonus`; `POWER_LIMITS.TIME = 3`; Vahi's `buff_base_value` is 1.
- `TIME_PACK_ID = "time_pack_v1"`, `TIME_RETURNS_HOURS = 20`, `NO_TIME = "NO_TIME"`.
- `timeCalls(powers: BuffTotals, calledAt: Date[], now?: Date): TimeCalls | null`, with `TimeCalls = { left: number; next_in_seconds: number | null }`. Null without Vahi; the seconds only when none is left.

- [x] Write the tests: null without the power; 1, 2 and 3 uses; a use returns after exactly 20 hours; with none left the time is that of the first to return; Vahi's words; its row in Your powers, and no mention without it.
- [x] Run them: they fail. Implement. Run again: they pass.

### Task 2: Opening the pack

**Files:** create `app/api/packs/time/route.ts`, `tests/timePack.test.ts`, `tests/timePack.db.test.ts`; modify `lib/engine.ts`, `lib/packs/service.ts`, `lib/store/*.ts`, `lib/types.ts`.

**Interfaces:**
- `GameStore.getEventTimes(userId: string, type: string, since: Date): Promise<Date[]>`
- `openTimePackForUser(user: User, opts?: { seed?: string }, store?: GameStore): Promise<OpenResult>` saves a `time_call` event, and refuses with 400 and `NO_TIME`.
- `openTimePayload(tx, actor, { clientRequestId, requestId? }): Promise<OpenResult>`
- `StatusPayload.time_calls: TimeCalls | null`
- `POST /api/packs/time` with `{ client_request_id: uuid }`

- [x] Write the tests: every line of the spec's exact cases, and the Review Focus. The database ones run in CI.
- [x] Run them: they fail. Implement. Run again: they pass.

### Task 3: Home

**Files:** create `app/components/TimeCall.tsx`, `tests/timeCall.test.ts`; modify `PackArea.tsx`, `TimeToReadyCountdown.tsx`, `HomeClient.tsx`, `app/hooks/usePackOpening.ts`, `app/lib/packRequest.ts`, `lib/packCopy.ts`, `docs/spec.md`, `docs/UI.md`.

**Interfaces:**
- `<TimeCall calls={TimeCalls | null} lost={boolean} busy={boolean} syncKey onReady onCall>`
- `usePackOpening` takes `timeLeft: number`, returns `openTimePack` and `timePackLost`; `PackSource` gains `"time"`.

- [x] Write the tests: the four rows of the spec's table; `NO_TIME` ends a lost request.
- [x] Run them: they fail. Implement. Run again: they pass.
- [ ] Update the docs, run `yarn test`, `yarn lint` and `npx tsc --noEmit`, and look at it in a browser.
