import { TIME_RETURNS_HOURS } from "./constants";
import type { BuffTotals, TimeCalls } from "./types";

const RETURNS_MS = TIME_RETURNS_HOURS * 3_600_000;

/** The earliest call that could still be holding a use back. */
export function heldSince(now = new Date()): Date {
  return new Date(now.getTime() - RETURNS_MS);
}

/**
 * How often you can call time forward now, given when you did before. Null without
 * Vahi on: only you can wear it, so the company's power is yours.
 */
export function timeCalls(
  powers: BuffTotals,
  calledAt: Date[],
  now = new Date(),
): TimeCalls | null {
  const uses = powers.time_calls;
  if (uses < 1) return null;
  const held = calledAt
    .map((at) => at.getTime() + RETURNS_MS - now.getTime())
    .filter((left) => left > 0)
    .sort((a, b) => b - a);
  if (held.length < uses) return { left: uses - held.length, next_in_seconds: null };
  return { left: 0, next_in_seconds: Math.ceil(held[uses - 1] / 1000) };
}
