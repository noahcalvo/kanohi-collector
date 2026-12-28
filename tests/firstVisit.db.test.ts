import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";

// Needs real transactions, so it only runs with a local throwaway Postgres.
// See "Testing" in README.md.
const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at this computer");
}

const PACK_ID = "free_daily_v1";

describe.skipIf(!url)("requests that overlap on the company", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let wearMask: (typeof import("../lib/company/wear"))["wearMask"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ wearMask } = await import("../lib/company/wear"));
    ({ openPackPayload } = await import("../lib/packs/service"));
  });

  afterAll(() => prisma.$disconnect());

  /** A player from before the company: a red Hau as Toa, an orange Huna as Turaga, and a red Miru. */
  async function oldPlayer() {
    const id = `first-visit-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        packs: { create: { packId: PACK_ID, fractionalUnits: 2 * PACK_UNITS_PER_PACK } },
        masks: {
          create: [
            { maskId: "1", ownedCount: 1, equippedSlot: "TOA", unlockedColors: ["red"], equippedColor: "red" },
            { maskId: "7", ownedCount: 1, equippedSlot: "TURAGA", unlockedColors: ["orange"], equippedColor: "orange" },
            { maskId: "3", ownedCount: 1, unlockedColors: ["red"] },
          ],
        },
      },
    });
    return id;
  }

  /** Sends both while the player's lock is taken, so they're sure to meet at it. */
  async function together<A, B>(
    userId: string,
    first: () => Promise<A>,
    second: () => Promise<B>,
  ): Promise<[A, B]> {
    let answers!: Promise<[A, B]>;
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT 1 FROM "UserPackProgress" WHERE "userId" = ${userId} FOR UPDATE
      `;
      answers = Promise.all([first(), second()]);
      // Failures are reported by the caller, after the lock is gone.
      answers.catch(() => {});
      await vi.waitFor(
        async () => {
          const [{ waiting }] = await prisma.$queryRaw<[{ waiting: number }]>`
            SELECT count(*)::int AS waiting FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock'
          `;
          expect(waiting).toBe(2);
        },
        { timeout: 3_000, interval: 10 },
      );
    });
    return answers;
  }

  const openPack = (userId: string) =>
    prisma.$transaction((tx) =>
      openPackPayload(
        tx,
        { isGuest: true, userId },
        { packId: PACK_ID, clientRequestId: randomUUID() },
      ),
    );

  async function saved(userId: string) {
    const [company, story, progress] = await Promise.all([
      prisma.companyMember.findMany({ where: { userId } }),
      prisma.storyEntry.findMany({ where: { userId } }),
      prisma.userPackProgress.findFirstOrThrow({ where: { userId } }),
    ]);
    return {
      company: Object.fromEntries(company.map((m) => [m.character, m.maskId && `${m.maskId} ${m.color}`])),
      keys: story.map((entry) => entry.key).sort(),
      members: company.length,
      units: progress.fractionalUnits,
    };
  }

  it("sets up one company when two first visits meet", async () => {
    const userId = await oldPlayer();
    const [a, b] = await together(
      userId,
      () => mePayload(true, userId),
      () => mePayload(true, userId),
    );
    expect(b.company).toEqual(a.company);
    expect(b.scenes).toEqual(a.scenes);
    expect(await saved(userId)).toEqual({
      company: { you: null, tahu: "1 red", vakama: "7 orange" },
      keys: ["joined:tahu", "joined:vakama"],
      members: 3,
      units: 2 * PACK_UNITS_PER_PACK,
    });
  });

  it("sets up one company when a first visit meets a pack open", async () => {
    const userId = await oldPlayer();
    const [, opened] = await together(
      userId,
      () => mePayload(true, userId),
      () => openPack(userId),
    );
    expect(opened.masks).toHaveLength(2);
    const { company, keys, units } = await saved(userId);
    expect(company).toMatchObject({ you: null, tahu: "1 red", vakama: "7 orange" });
    expect(new Set(keys).size).toBe(keys.length);
    expect(units).toBe(PACK_UNITS_PER_PACK);
  });

  it("leaves each mask and color on one character when two swaps meet", async () => {
    const userId = await oldPlayer();
    await mePayload(true, userId);
    await together(
      userId,
      () => wearMask(true, userId, { character: "you", maskId: "3", color: "red" }),
      () => wearMask(true, userId, { character: "tahu", maskId: "3", confirmPackLoss: true }),
    ).catch((err) => {
      // If Tahu's goes first, the red one is his and yours is refused.
      expect(err).toMatchObject({ statusCode: 409 });
    });
    const { company } = await saved(userId);
    expect(company.tahu).toBe("3 red");
    expect([null, "3 standard"]).toContain(company.you);
  });
});
