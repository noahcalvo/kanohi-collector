import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK, PACK_UNIT_SECONDS } from "../lib/constants";
import type { GameStore } from "../lib/store/gameStore";
import type { OpenResult } from "../lib/types";
import { TEST_DATABASE_URL, untilWaiting } from "./overlap";

const PACK_ID = "free_daily_v1";
const HAU = "1";
const PITY = 5;

describe.skipIf(!TEST_DATABASE_URL)("a pack status that overlaps a pack open", () => {
  let prisma: PrismaClient;
  let prismaStore: GameStore;
  let packStatus: (typeof import("../lib/engine"))["packStatus"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ prismaStore } = await import("../lib/store/prismaStore"));
    ({ packStatus } = await import("../lib/engine"));
    ({ openPackPayload } = await import("../lib/packs/service"));
  });

  afterAll(() => prisma.$disconnect());

  /** A player with one pack, and the time for two more units. */
  async function newPlayer(isGuest: boolean) {
    const id = `pack-status-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        packs: {
          create: {
            packId: PACK_ID,
            fractionalUnits: PACK_UNITS_PER_PACK,
            pityCounter: PITY,
            // The pack was looked into already, so what it holds is known.
            waitingLook: [HAU, HAU],
          },
        },
      },
    });
    // The first visit settles the timer, so it has to be over.
    await packStatus(isGuest, id, PACK_ID);
    await prisma.userPackProgress.updateMany({
      where: { userId: id },
      data: { lastUnitTs: new Date(Date.now() - 2 * PACK_UNIT_SECONDS * 1000) },
    });
    return id;
  }

  it.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("keeps the pack spent for %s", async (_, isGuest) => {
    const userId = await newPlayer(isGuest);
    let opening: Promise<OpenResult> | undefined;
    let reading!: ReturnType<typeof packStatus>;

    await prisma.$transaction(async (tx) => {
      // No one can save a mask, so the pack stops halfway, holding the player's lock.
      await tx.$executeRaw`LOCK TABLE "UserMask" IN SHARE MODE`;
      reading = packStatus(isGuest, userId, PACK_ID, {
        ...prismaStore,
        // The pack starts to open right after the status reads the timer.
        async getUserPackProgress(...args) {
          const progress = await prismaStore.getUserPackProgress(...args);
          if (!opening) {
            opening = prisma.$transaction(
              (open) =>
                openPackPayload(
                  open,
                  { isGuest, userId },
                  { packId: PACK_ID, clientRequestId: randomUUID() },
                ) as Promise<OpenResult>,
            );
            // Failures are reported below, after the lock is gone.
            opening.catch(() => {});
            await untilWaiting(prisma, 1);
          }
          return progress;
        },
      });
      reading.catch(() => {});
      // Now the status waits too, to save what it earned.
      await untilWaiting(prisma, 2);
    });
    const [status, opened] = await Promise.all([reading, opening!]);

    const saved = await prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
    expect(saved).toMatchObject({ fractionalUnits: 2, pityCounter: opened.pity_counter });
    expect(saved.pityCounter).not.toBe(PITY);
    expect(saved.lastPackClaimTs).not.toBeNull();
    expect(status).toMatchObject({
      stored_packs: 0,
      fractional_units: 2,
      pity_counter: opened.pity_counter,
    });
  });
});
