# Your powers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A sheet on Home that shows every power the company gives, added up, and who gives what.

**Architecture:** A pure function in `lib/powers.ts` turns the company into rows with their words, on top of `companyPowers`. `<PowersSheet>` draws them in the shared `<Sheet>`, and `Company` holds the button.

**Tech Stack:** Next.js 14, TypeScript, Tailwind, Vitest. Nothing new.

**Spec:** [2026-12-29-your-powers-design.md](../specs/2026-12-29-your-powers-design.md)

## Global Constraints

- No change to the rules, limits, database or API.
- Words are the ones in the spec's table, word for word. Names of powers come from `BUFF_LABELS`.
- Silent, and no lesson.
- Nothing names or hints at someone whose arrival hasn't been shown.

## Review Focus

- An unmet friend gives the only power: Home looks as if nobody had joined (Task 2).
- An unmet friend adds to a total: it's right, and says "Someone" without their mask (Task 1).
- A level 1 Matatu at half power gives ¼ of a pack: no "+0 packs" (Task 1).
- Parts pass the limit: the total stops there and the parts stay whole (Task 1).
- You wear Vahi or your old mask: no row for it (Task 1).

### Task 1: The rows

**Files:** create `lib/powers.ts`, `tests/powers.test.ts`; modify `lib/buffs.ts` (export `TOTAL_FOR`).

**Interfaces:**
- Consumes: `companyPowers`, `powerShare`, `POWER_LIMITS`, `packCap`, `CompanyView`, `Known`.
- Produces: `powerRows(view: CompanyView): { given: PowerRow[]; missing: string[] }`, where `PowerRow` is `{ power: BuffType; name: string; total: string; meaning: string; filled: number; atLimit: boolean; givers: PowerGiver[] }` and `PowerGiver` is `{ who: Known; worn: Worn | null; detail: string; part: string }`.

- [x] Write `tests/powers.test.ts`: the order and words of all seven, parts of Tahu's Hau and Nuju's Matatu, each line of the Review Focus, totals equal to `companyPowers`.
- [x] Run `yarn test tests/powers.test.ts`: fails, as the module is missing.
- [x] Write `lib/powers.ts`. Run again: passes.

### Task 2: The sheet and its button

**Files:** create `app/components/PowersSheet.tsx`, `app/components/ShapeInTheMist.tsx`; modify `Company.tsx`, `Sheet.tsx`, `PlayerCard.tsx`, `app/(home)/loading.tsx`, `tests/companyView.test.ts`, `docs/spec.md`, `docs/UI.md`.

**Interfaces:**
- Consumes: `powerRows`.
- Produces: `<PowersSheet view onClose>`, `<PowerList view>` for tests, `<SheetClose onClose>` in `Sheet.tsx`, which `PlayerCard` uses too.

- [x] Add tests: the button is on Home when someone you've met gives a power, and not with only an unmet friend or your old mask; the list shows totals, "At its limit", "Someone" and what's missing, with every row closed.
- [x] Run `yarn test tests/companyView.test.ts`: the new ones fail.
- [x] Build it, with the look of option A in the mockups. Run again: passes.
- [x] Update the two documents.
- [x] Run `yarn test`, `yarn lint`, `npx tsc --noEmit`: all pass.
- [x] Check in a browser: phone and desktop, keyboard, focus back on the button, reduced motion.
