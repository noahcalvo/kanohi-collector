import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LOOK_GONE, PACK_UNITS_PER_PACK, PACK_UNIT_SECONDS } from "../lib/constants";
import type { LookAction } from "../lib/types";

// Needs real transactions, so it only runs with a local throwaway Postgres.
// See "Testing" in README.md.
const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at this computer");
}

const actor = vi.hoisted(() => ({ userId: "", isGuest: true, setCookie: false }));
vi.mock("../lib/auth", () => ({ getUserId: async () => ({ ...actor }) }));

const PACK_ID = "free_daily_v1";
const WAITING = ["7", "3"];

describe.skipIf(!url)("overlapping requests about a look", () => {
  let prisma: PrismaClient;
  let handler: (req: Request) => Promise<Response>;
  let packStatus: (typeof import("../lib/engine"))["packStatus"];

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ packStatus } = await import("../lib/engine"));
    ({ POST: handler } = await import("../app/api/packs/open/route"));
  });

  afterAll(() => prisma.$disconnect());

  /** Kopaka in a level 5 Akaku, two packs, and maybe a look that's waiting. */
  async function newPlayer(isGuest: boolean, waitingLook: string[] = []) {
    const id = `look-${randomUUID()}`;
    Object.assign(actor, { userId: id, isGuest });
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        packs: {
          create: { packId: PACK_ID, fractionalUnits: 2 * PACK_UNITS_PER_PACK, waitingLook },
        },
        masks: {
          create: [{ maskId: "5", ownedCount: 1, level: 5, unlockedColors: ["white"] }],
        },
      },
    });
    return id;
  }

  const send = async (body: object) => {
    const res = await handler(
      new Request("http://localhost/", {
        method: "POST",
        body: JSON.stringify({ pack_id: PACK_ID, can_look: true, ...body }),
      }),
    );
    return { status: res.status, body: await res.json() };
  };
  const choose = (action: LookAction, id: string) =>
    send({ client_request_id: id, choice: { action, mask_ids: WAITING } });

  async function untilWaiting(count: number) {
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

  /** Sends both while the player's pack is locked, so they're sure to overlap. */
  async function together<T>(userId: string, first: () => Promise<T>, second: () => Promise<T>) {
    let answers: Promise<T>[] = [];
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT 1 FROM "UserPackProgress" WHERE "userId" = ${userId} FOR UPDATE
      `;
      answers = [first()];
      await untilWaiting(1);
      answers.push(second());
      await untilWaiting(2);
    });
    return Promise.all(answers);
  }

  const saved = async (userId: string) => {
    const progress = await prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
    return {
      opens: await prisma.packOpen.count({ where: { userId } }),
      units: progress.fractionalUnits,
      waiting: progress.waitingLook,
    };
  };

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    it("give one look, and leave the request free for the choice", async () => {
      // Half of all packs give one.
      for (let i = 0; i < 40; i += 1) {
        const userId = await newPlayer(isGuest);
        const id = randomUUID();
        const open = () => send({ client_request_id: id });
        const [first, second] = await together(userId, open, open);
        expect(first.status).toBe(200);
        expect(second).toEqual(first);
        if (!first.body.look) continue;

        const mask_ids = first.body.look.masks.map((m: { mask_id: string }) => m.mask_id);
        expect(await saved(userId)).toEqual({
          opens: 0,
          units: 2 * PACK_UNITS_PER_PACK,
          waiting: mask_ids,
        });
        const kept = await send({ client_request_id: id, choice: { action: "keep", mask_ids } });
        expect(kept.body.masks.map((m: { mask_id: string }) => m.mask_id)).toEqual(mask_ids);
        expect(await saved(userId)).toEqual({
          opens: 1,
          units: PACK_UNITS_PER_PACK,
          waiting: [],
        });
        return;
      }
      throw new Error("no look came");
    });

    it.each(["keep", "swap"] as const)("open one pack when a %s is sent twice", async (action) => {
      const userId = await newPlayer(isGuest, WAITING);
      const id = randomUUID();
      const [first, second] = await together(
        userId,
        () => choose(action, id),
        () => choose(action, id),
      );
      expect(first.status).toBe(200);
      expect(first.body.masks).toHaveLength(2);
      expect(second).toEqual(first);
      expect(await saved(userId)).toEqual({ opens: 1, units: PACK_UNITS_PER_PACK, waiting: [] });
    });

    it("open one pack when two devices choose differently", async () => {
      const userId = await newPlayer(isGuest, WAITING);
      const [first, second] = await together(
        userId,
        () => choose("keep", randomUUID()),
        () => choose("swap", randomUUID()),
      );
      expect(first.status).toBe(200);
      // A signed-in player's second request waits earlier, then counts as too soon.
      if (isGuest) expect(second).toMatchObject({ status: 409, body: { code: LOOK_GONE } });
      else expect([409, 429]).toContain(second.status);
      expect(await saved(userId)).toEqual({ opens: 1, units: PACK_UNITS_PER_PACK, waiting: [] });
    });
  });

  it("keep the look when the timer is saved meanwhile", async () => {
    const userId = await newPlayer(true, WAITING);
    await prisma.userPackProgress.updateMany({
      where: { userId },
      data: { lastUnitTs: new Date(Date.now() - 2 * PACK_UNIT_SECONDS * 1000) },
    });
    await packStatus(true, userId, PACK_ID);
    const { units, waiting } = await saved(userId);
    expect(units).toBeGreaterThan(2 * PACK_UNITS_PER_PACK);
    expect(waiting).toEqual(WAITING);
  });
});
