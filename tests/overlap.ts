import type { PrismaClient } from "@prisma/client";
import { expect, vi } from "vitest";

// For tests that need real transactions, so they only run with a local throwaway
// Postgres. See "Testing" in README.md.
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
if (
  TEST_DATABASE_URL &&
  !["localhost", "127.0.0.1", "[::1]"].includes(new URL(TEST_DATABASE_URL).hostname)
) {
  throw new Error("TEST_DATABASE_URL must point at this computer");
}

/** Resolves once that many requests are waiting for a lock. */
export async function untilWaiting(prisma: PrismaClient, count: number) {
  await vi.waitFor(
    async () => {
      const [{ waiting }] = await prisma.$queryRaw<[{ waiting: number }]>`
        SELECT count(*)::int AS waiting FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'
      `;
      expect(waiting).toBe(count);
    },
    { timeout: 3_000, interval: 10 },
  );
}

/** Sends both while the player's lock is taken, so they get it one after the other. */
export async function together<A, B>(
  prisma: PrismaClient,
  userId: string,
  first: () => Promise<A>,
  second: () => Promise<B>,
): Promise<[A, B]> {
  let answers!: Promise<[A, B]>;
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT 1 FROM "UserPackProgress" WHERE "userId" = ${userId} FOR UPDATE
    `;
    const a = first();
    // Failures are reported by the caller, after the lock is gone.
    a.catch(() => {});
    await untilWaiting(prisma, 1);
    answers = Promise.all([a, second()]);
    answers.catch(() => {});
    await untilWaiting(prisma, 2);
  });
  return answers;
}
