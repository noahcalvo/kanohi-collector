import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FRIEND_PACKS_PER_WEEK, PACK_UNITS_PER_PACK } from "../lib/constants";
import { TEST_DATABASE_URL } from "./overlap";

const PACK_ID = "free_daily_v1";
const HOUR_MS = 3_600_000;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS);

type Actor = { isGuest: boolean; userId: string };
const who = vi.hoisted(() => ({ actor: null as { isGuest: boolean; userId: string } | null }));
vi.mock("../lib/auth", () => ({
  getUserId: async () => who.actor ?? { userId: null, isGuest: false },
}));
vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

describe.skipIf(!TEST_DATABASE_URL)("the list of friends", () => {
  let prisma: PrismaClient;
  let friendsPayload: (typeof import("../lib/friends/list"))["friendsPayload"];
  let service: typeof import("../lib/friends/service");
  let queries = 0;

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    // The app takes a client that's already there, so this one can count its queries.
    const { PrismaClient } = await import("@prisma/client");
    const counting = new PrismaClient({ log: [{ emit: "event", level: "query" }] });
    counting.$on("query", () => (queries += 1));
    global.__prisma = counting;
    ({ prisma } = await import("../lib/db/prisma"));
    expect(prisma).toBe(counting);
    ({ friendsPayload } = await import("../lib/friends/list"));
    service = await import("../lib/friends/service");
  });

  beforeEach(() => {
    who.actor = null;
  });

  afterAll(() => prisma.$disconnect());

  const everyone: { id: string; actor: Actor }[] = [];

  /** Someone with a red Hau who has met Tahu and seen Naming day. */
  async function player(name: string | null, { isGuest = false, masks = 1 } = {}) {
    const id = `friend-list-${randomUUID()}`;
    const actor = { isGuest, userId: isGuest ? id : `clerk-${id}` };
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : actor.userId,
        createdAt: hoursAgo(41 * 24 + 1),
        packs: { create: { packId: PACK_ID, fractionalUnits: PACK_UNITS_PER_PACK } },
        masks: {
          create: masks ? [{ maskId: "1", ownedCount: 1, level: 3, unlockedColors: ["red"] }] : [],
        },
        company: {
          create: masks
            ? [{ character: "you" }, { character: "tahu", maskId: "1", color: "red" }]
            : [],
        },
        story: {
          create: masks
            ? ["joined:tahu", "memory:naming-day"].map((key) => ({ key, seenAt: hoursAgo(1) }))
            : [],
        },
      },
    });
    const code = name && (await service.saveFriendName(actor, name)).code;
    const someone = { id, actor, code: code ?? "" };
    everyone.push(someone);
    return someone;
  }
  type Player = Awaited<ReturnType<typeof player>>;
  const befriend = async (a: Player, b: Player) => (await service.addFriend(a.actor, b.code)).id;

  /** No id of anyone in these tests, and no Clerk id either, is anywhere in an answer. */
  function expectNoPlayerIds(answer: unknown) {
    const text = JSON.stringify(answer) ?? "";
    for (const { id, actor } of everyone) {
      expect(text).not.toContain(id);
      expect(text).not.toContain(actor.userId);
    }
  }

  it("saves each player's eyes for them and their friends, including guests", async () => {
    const { PATCH } = await import("../app/api/me/eye-color/route");
    const { mePayload } = await import("../lib/engine");
    const a = await player("Noah", { isGuest: true });
    const b = await player("Lena");
    await befriend(a, b);
    const change = (data: unknown) =>
      PATCH(new Request("https://example.org/api/me/eye-color", {
        method: "PATCH",
        body: JSON.stringify(data),
      }));
    expect((await change({ color: "red" })).status).toBe(401);
    for (const [actor, color] of [[a.actor, "light blue"], [b.actor, "dark pink"]] as const) {
      who.actor = actor;
      const response = await change({ color });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ eye_color: color });
      expect((await change({ color: "__proto__" })).ok).toBe(false);
      expect((await change({ color: "red", userId: a.id })).ok).toBe(false);
      expect((await mePayload(actor.isGuest, actor.userId)).eye_color).toBe(color);
    }
    const friends = await friendsPayload(a.actor);
    expectNoPlayerIds(friends);
    expect(friends.friends[0].eye_color).toBe("dark pink");
    expect((await friendsPayload(b.actor)).friends[0].eye_color).toBe("light blue");
    expect((await change({ color: "default" })).ok).toBe(true);
    expect((await friendsPayload(a.actor)).friends[0].eye_color).toBe("default");

    await prisma.user.update({ where: { id: b.id }, data: { eyeColor: "future-color" } });
    expect((await friendsPayload(a.actor)).friends[0].eye_color).toBe("default");
    expect((await change({ color: "red" })).ok).toBe(false);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: b.id } })).eyeColor).toBe("future-color");
  });

  it("is empty before there's a name or a mask", async () => {
    const { actor } = await player(null, { isGuest: true, masks: 0 });
    expect(await friendsPayload(actor)).toEqual({
      name: null,
      code: null,
      can_add: false,
      friends: [],
    });
  });

  it("has your name, your code with its dash, and what you may see of a friend", async () => {
    const [noah, lena] = [await player("Noah"), await player("Lena")];
    const id = await befriend(noah, lena);
    const payload = await friendsPayload(noah.actor);
    expect(payload).toEqual({
      name: "Noah",
      code: `${noah.code.slice(0, 4)}-${noah.code.slice(4)}`,
      can_add: true,
      friends: [
        {
          id,
          name: "Lena",
          eye_color: "default",
          level: 3,
          days: 41,
          worn: { kind: "old" },
          joined: ["tahu"],
          masks_found: 1,
          favorites: [],
          send: { kind: "ready" },
        },
      ],
    });
  });

  it("starts with the newest friend, and leaves out whoever was removed", async () => {
    const noah = await player("Noah");
    const [lena, sam, kim] = [await player("Lena"), await player("Sam"), await player("Kim")];
    const lenas = await befriend(noah, lena);
    // Either side can have started it.
    await befriend(sam, noah);
    const kims = await befriend(noah, kim);
    const names = async (by: Player) =>
      (await friendsPayload(by.actor)).friends.map(({ name }) => name);
    expect(await names(noah)).toEqual(["Kim", "Sam", "Lena"]);

    await service.removeFriend(kim.actor, kims);
    expect(await names(noah)).toEqual(["Sam", "Lena"]);
    expect(await names(kim)).toEqual([]);

    await service.removeFriend(noah.actor, lenas);
    await befriend(noah, lena);
    expect(await names(noah)).toEqual(["Lena", "Sam"]);
  });

  it("says for each friend whether they can be sent a pack", async () => {
    const noah = await player("Noah");
    const [lena, sam, kim] = [await player("Lena"), await player("Sam"), await player("Kim")];
    const lenas = await befriend(noah, lena);
    await befriend(noah, sam);
    await befriend(noah, kim);
    await service.sendFriendPack(noah.actor, lenas, randomUUID());
    const { sentAt } = await prisma.friendPack.findFirstOrThrow({ where: { receiverId: lena.id } });
    await prisma.friendPack.createMany({
      data: Array.from({ length: FRIEND_PACKS_PER_WEEK }, () => ({
        senderId: kim.id,
        receiverId: sam.id,
        senderName: "Kim",
        clientRequestId: randomUUID(),
        sentAt: hoursAgo(1),
      })),
    });

    const { friends } = await friendsPayload(noah.actor);
    expect(friends.map(({ name, send }) => [name, send])).toEqual([
      ["Kim", { kind: "ready" }],
      ["Sam", { kind: "full" }],
      ["Lena", { kind: "resting", until: new Date(sentAt.getTime() + 72 * HOUR_MS).toISOString() }],
    ]);
  });

  it("doesn't change anything of a friend's", async () => {
    // Lena hasn't played since before the company, so a visit of hers would set it up.
    const [noah, lena] = [await player("Noah"), await player("Lena")];
    await befriend(noah, lena);
    await prisma.companyMember.deleteMany({ where: { userId: lena.id } });
    const before = await prisma.user.findUnique({
      where: { id: lena.id },
      include: { masks: true, company: true, story: true, packs: true },
    });
    const { friends } = await friendsPayload(noah.actor);
    expect(friends[0]).toMatchObject({ worn: { kind: "old" }, joined: [] });
    expect(
      await prisma.user.findUnique({
        where: { id: lena.id },
        include: { masks: true, company: true, story: true, packs: true },
      }),
    ).toEqual(before);
  });

  it("takes as many queries for 20 friends as for one", async () => {
    const noah = await player("Noah");
    // Events arrive a little later than answers, also those of whatever came before.
    const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
    const count = async () => {
      await settle();
      queries = 0;
      const { friends } = await friendsPayload(noah.actor);
      await settle();
      return { friends: friends.length, queries };
    };
    await befriend(noah, await player("Lena"));
    // The first visit also brings their own story up to date.
    await friendsPayload(noah.actor);
    const one = await count();
    for (let i = 0; i < 19; i++) await befriend(noah, await player(`Friend ${i}`));
    const twenty = await count();
    expect([one.friends, twenty.friends]).toEqual([1, 20]);
    expect(one.queries).toBeGreaterThan(0);
    expect(twenty.queries).toBe(one.queries);
  });

  it("never holds a player's id, and neither does any answer of the service", async () => {
    for (const isGuest of [true, false]) {
      const [noah, lena] = [await player("Noah", { isGuest }), await player("Lena", { isGuest })];
      const added = await service.addFriend(noah.actor, lena.code);
      expectNoPlayerIds([
        added,
        await friendsPayload(noah.actor),
        await friendsPayload(lena.actor),
        await service.friendInvite(noah.actor, lena.code),
        await service.saveFriendName(noah.actor, "Someone"),
        await service.changeFriendCode(noah.actor),
        await service.sendFriendPack(noah.actor, added.id, randomUUID()).catch((err) => err.message),
        await service.removeFriend(noah.actor, added.id),
      ]);
    }
  });

  describe("over the API", () => {
    const routes = {
      list: () => import("../app/api/friends/route"),
      me: () => import("../app/api/friends/me/route"),
      code: () => import("../app/api/friends/code/route"),
      friend: () => import("../app/api/friends/[id]/route"),
      pack: () => import("../app/api/friends/[id]/pack/route"),
    };

    async function call(
      by: Player | null,
      handler: (req: Request) => Promise<Response>,
      body?: unknown,
    ) {
      who.actor = by && by.actor;
      const res = await handler(
        new Request("http://localhost/", {
          method: "POST",
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
      );
      const answer = { status: res.status, body: await res.json() };
      expectNoPlayerIds(answer);
      return answer;
    }

    it("goes from a name to a sent pack, and to an end", async () => {
      const [noah, lena] = [await player(null), await player("Lena")];
      const { GET, POST } = await routes.list();
      const { PATCH } = await routes.me();
      const { POST: change } = await routes.code();
      const { DELETE } = await routes.friend();
      const { POST: sendPack } = await routes.pack();

      const named = await call(noah, PATCH, { name: " Noah " });
      expect(named).toEqual({
        status: 200,
        body: { name: "Noah", code: expect.stringMatching(/^\w{4}-\w{4}$/) },
      });
      const changed = await call(noah, change);
      expect(changed).toEqual({
        status: 200,
        body: { code: expect.stringMatching(/^\w{4}-\w{4}$/) },
      });
      expect(changed.body.code).not.toBe(named.body.code);

      const added = await call(noah, POST, { code: lena.code });
      expect(added).toEqual({ status: 200, body: { id: expect.any(String), name: "Lena" } });
      const { id } = added.body;
      const list = await call(noah, GET);
      expect(list.body).toMatchObject({ code: changed.body.code, friends: [{ id, name: "Lena" }] });

      const request = { client_request_id: randomUUID() };
      const send = () => call(noah, (req) => sendPack(req, { params: { id } }), request);
      expect(await send()).toEqual({ status: 200, body: { ok: true } });
      expect(await send()).toEqual({ status: 200, body: { ok: true } });
      expect(await prisma.friendPack.count({ where: { receiverId: lena.id } })).toBe(1);

      const remove = () => call(noah, (req) => DELETE(req, { params: { id } }));
      expect(await remove()).toEqual({ status: 200, body: { ok: true } });
      expect((await call(lena, GET)).body.friends).toEqual([]);
    });

    it("says why it can't, with a code and never with a 400", async () => {
      const [noah, lena] = [await player("Noah"), await player("Lena")];
      const { POST } = await routes.list();
      const { POST: sendPack } = await routes.pack();
      const { DELETE } = await routes.friend();
      expect(await call(noah, POST, { code: "KR7M-4XTD" })).toMatchObject({
        status: 404,
        body: { code: "BAD_CODE", error: "This code doesn't work." },
      });
      expect(await call(noah, POST, { code: noah.code })).toMatchObject({
        status: 409,
        body: { code: "OWN_CODE" },
      });
      const id = await befriend(noah, lena);
      const send = (body: unknown) =>
        call(noah, (req) => sendPack(req, { params: { id } }), body);
      await send({ client_request_id: randomUUID() });
      expect(await send({ client_request_id: randomUUID() })).toMatchObject({
        status: 409,
        body: { code: "CANT_SEND" },
      });
      for (const body of [{ client_request_id: "not-a-uuid" }, {}, undefined]) {
        expect(await send(body)).toMatchObject({ status: 409, body: { code: "BAD_REQUEST" } });
      }
      const stranger = await player("Sam");
      expect(await call(stranger, (req) => DELETE(req, { params: { id } }))).toMatchObject({
        status: 404,
        body: { code: "NO_FRIEND" },
      });
    });

    it("needs a player", async () => {
      const { GET, POST } = await routes.list();
      expect((await call(null, GET)).status).toBe(401);
      expect((await call(null, POST, { code: "KR7M-4XTD" })).status).toBe(401);
    });

    it("keeps an error it doesn't know to itself, as Prisma's can hold a player's id", async () => {
      const noah = await player("Noah", { isGuest: true });
      const { GET } = await routes.list();
      const failing = vi
        .spyOn(prisma.friendship, "findMany")
        .mockRejectedValueOnce(new Error(`Invalid where: { userAId: "${noah.id}" }`));
      const { status, body } = await call(noah, GET);
      expect(failing).toHaveBeenCalled();
      failing.mockRestore();
      expect(status).toBe(500);
      expect(body.error).toBe("Something went wrong.");
    });
  });
});
