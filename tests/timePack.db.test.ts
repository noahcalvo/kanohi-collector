import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NO_TIME, PACK_UNITS_PER_PACK } from "../lib/constants";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";

describe.skipIf(!TEST_DATABASE_URL)("calling time forward twice at once", () => {
  let prisma: PrismaClient;
  let engine: typeof import("../lib/engine");
  let service: typeof import("../lib/packs/service");

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    engine = await import("../lib/engine");
    service = await import("../lib/packs/service");
  });

  afterAll(() => prisma.$disconnect());

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("by %s", (_, isGuest) => {
    /** Someone in a level 1 Vahi, so with one use, and two packs stored. */
    async function player() {
      const id = `time-${randomUUID()}`;
      await prisma.user.create({
        data: {
          id,
          clerkId: isGuest ? null : id,
          packs: { create: { packId: PACK_ID, fractionalUnits: 2 * PACK_UNITS_PER_PACK } },
          masks: { create: [{ maskId: "13", ownedCount: 1, unlockedColors: ["gold"] }] },
          company: { create: [{ character: "you", maskId: "13", color: "gold" }] },
        },
      });
      return id;
    }
    const call = (userId: string, clientRequestId: string) =>
      prisma.$transaction((tx) =>
        service.openTimePayload(tx, { isGuest, userId }, { clientRequestId }),
      );
    const opens = (userId: string) => prisma.packOpen.count({ where: { userId } });
    const shown = ({ masks }: Awaited<ReturnType<typeof call>>) =>
      masks.map((m) => [m.mask_id, m.color, m.is_new, m.final_level_after]);

    it("gives one request the same pack both times", async () => {
      const userId = await player();
      const id = randomUUID();
      const [first, second] = await together(
        prisma,
        userId,
        () => call(userId, id),
        () => call(userId, id),
      );
      expect(shown(second)).toEqual(shown(first));

      await prisma.companyMember.updateMany({
        where: { userId, character: "you" },
        data: { maskId: null, color: null },
      });
      expect(shown(await call(userId, id))).toEqual(shown(first));
      expect(await opens(userId)).toBe(1);
    });

    it("gives two requests one use between them", async () => {
      const userId = await player();
      const settled = (request: Promise<unknown>) =>
        request.then(
          () => "opened",
          (err) => err.extra?.code,
        );
      const answers = await together(
        prisma,
        userId,
        () => settled(call(userId, randomUUID())),
        () => settled(call(userId, randomUUID())),
      );
      expect([...answers].sort()).toEqual([NO_TIME, "opened"]);
      expect(await opens(userId)).toBe(1);

      const status = await engine.packStatus(isGuest, userId, PACK_ID);
      expect(status).toMatchObject({ stored_packs: 2, time_calls: { left: 0 } });
    });
  });
});
