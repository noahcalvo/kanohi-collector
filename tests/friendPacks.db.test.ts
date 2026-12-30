import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FRIEND_PACKS_PER_WEEK, NO_GIFT, PACK_UNITS_PER_PACK } from "../lib/constants";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";
const HOUR_MS = 3_600_000;
const CANT_SEND = { statusCode: 409, extra: { code: "CANT_SEND" } };
const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS);

describe.skipIf(!TEST_DATABASE_URL)("friends' packs in the database", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let friends: typeof import("../lib/friends/service");
  let packs: typeof import("../lib/packs/service");

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    friends = await import("../lib/friends/service");
    packs = await import("../lib/packs/service");
  });

  afterAll(() => prisma.$disconnect());

  /** Someone who can send packs, unless told otherwise. */
  async function player(name: string, { isGuest = false, seenNamingDay = true } = {}) {
    const id = `friend-packs-${randomUUID()}`;
    const userId = isGuest ? id : `clerk-${id}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : userId,
        packs: { create: { packId: PACK_ID, fractionalUnits: PACK_UNITS_PER_PACK } },
        masks: { create: [{ maskId: "1", ownedCount: 1 }] },
        story: {
          // Reached either way. Only having seen it counts.
          create: { key: "memory:naming-day", seenAt: seenNamingDay ? new Date() : null },
        },
      },
    });
    const actor = { isGuest, userId };
    const { code } = await friends.saveFriendName(actor, name);
    return { id, actor, code, name };
  }
  type Player = Awaited<ReturnType<typeof player>>;

  /** Makes two players friends, and gives the friendship's id. */
  const befriend = async (a: Player, b: Player) => (await friends.addFriend(a.actor, b.code)).id;
  const send = (from: Player, friendship: string, request: string = randomUUID()) =>
    friends.sendFriendPack(from.actor, friendship, request);
  const sentTo = ({ id }: Player) =>
    prisma.friendPack.findMany({ where: { receiverId: id }, orderBy: { sentAt: "asc" } });
  const caught = (work: Promise<unknown>) => work.then(() => "sent", (err: unknown) => err);

  /** Packs that others have already sent someone. */
  async function received(by: Player, count: number, sentAt = hoursAgo(1)) {
    const others = Array.from({ length: count }, () => `friend-packs-${randomUUID()}`);
    await prisma.user.createMany({ data: others.map((id) => ({ id })) });
    await prisma.friendPack.createMany({
      data: others.map((senderId) => ({
        senderId,
        receiverId: by.id,
        senderName: "Someone",
        clientRequestId: randomUUID(),
        sentAt,
      })),
    });
  }

  async function pair() {
    const [lena, noah] = [await player("Lena"), await player("Noah")];
    return { lena, noah, friendship: await befriend(noah, lena) };
  }

  describe("sending", () => {
    it("saves one that waits for the friend, with the sender's name", async () => {
      const { lena, noah, friendship } = await pair();
      expect(await send(noah, friendship)).toBeUndefined();
      expect(await sentTo(lena)).toMatchObject([
        { senderId: noah.id, senderName: "Noah", openedAt: null },
      ]);
      expect(await sentTo(noah)).toEqual([]);
    });

    it("works both ways, and to a guest", async () => {
      const [guest, noah] = [await player("Lena", { isGuest: true }), await player("Noah")];
      await send(noah, await befriend(guest, noah));
      expect(await sentTo(guest)).toHaveLength(1);
      const { lena, noah: other, friendship } = await pair();
      await send(other, friendship);
      await send(lena, friendship);
      expect(await sentTo(other)).toHaveLength(1);
    });

    it("gives the last of the five places to one of two friends", async () => {
      const [lena, noah, sam] = [await player("Lena"), await player("Noah"), await player("Sam")];
      const [noahs, sams] = [await befriend(noah, lena), await befriend(sam, lena)];
      await received(lena, FRIEND_PACKS_PER_WEEK - 1);
      const answers = await together(
        prisma,
        lena.id,
        () => caught(send(noah, noahs)),
        () => caught(send(sam, sams)),
      );
      expect(await sentTo(lena)).toHaveLength(FRIEND_PACKS_PER_WEEK);
      expect(answers.filter((answer) => answer === "sent")).toHaveLength(1);
      expect(answers.find((answer) => answer !== "sent")).toMatchObject(CANT_SEND);
    });

    it("has a place again once the first of five is a week old", async () => {
      const { lena, noah, friendship } = await pair();
      await received(lena, FRIEND_PACKS_PER_WEEK - 1);
      await received(lena, 1, hoursAgo(7 * 24 + 1));
      await send(noah, friendship);
      expect(await sentTo(lena)).toHaveLength(FRIEND_PACKS_PER_WEEK + 1);
    });

    it("saves one pack when the same request comes twice at once, or again later", async () => {
      const { lena, noah, friendship } = await pair();
      const request = randomUUID();
      const again = () => send(noah, friendship, request);
      await together(prisma, lena.id, again, again);
      await again();
      expect(await sentTo(lena)).toHaveLength(1);
      // The answer was lost, and they were removed before asking again.
      await friends.removeFriend(lena.actor, friendship);
      await again();
      expect(await sentTo(lena)).toHaveLength(1);
    });

    it("needs three days between two to the same friend", async () => {
      const { lena, noah, friendship } = await pair();
      await send(noah, friendship);
      await expect(send(noah, friendship)).rejects.toMatchObject(CANT_SEND);
      await prisma.friendPack.updateMany({
        where: { receiverId: lena.id },
        data: { sentAt: hoursAgo(71) },
      });
      await expect(send(noah, friendship)).rejects.toMatchObject(CANT_SEND);
      expect(await sentTo(lena)).toHaveLength(1);
      await prisma.friendPack.updateMany({
        where: { receiverId: lena.id },
        data: { sentAt: hoursAgo(73) },
      });
      await send(noah, friendship);
      expect(await sentTo(lena)).toHaveLength(2);
    });

    it("doesn't make those three days shorter when they remove and add each other", async () => {
      const { lena, noah, friendship } = await pair();
      await send(noah, friendship);
      await friends.removeFriend(noah.actor, friendship);
      expect(await befriend(noah, lena)).toBe(friendship);
      await expect(send(noah, friendship)).rejects.toMatchObject(CANT_SEND);
      expect(await sentTo(lena)).toHaveLength(1);
    });

    it.each([
      ["a guest", { isGuest: true }],
      ["someone who hasn't seen Naming day", { seenNamingDay: false }],
    ])("isn't for %s", async (_, who) => {
      const [lena, noah] = [await player("Lena"), await player("Noah", who)];
      await expect(send(noah, await befriend(noah, lena))).rejects.toMatchObject(CANT_SEND);
      expect(await sentTo(lena)).toEqual([]);
    });

    it("isn't for a friend who was removed, or one who did it", async () => {
      const { lena, noah, friendship } = await pair();
      await friends.removeFriend(lena.actor, friendship);
      await expect(send(noah, friendship)).rejects.toMatchObject(CANT_SEND);
      await expect(send(lena, friendship)).rejects.toMatchObject(CANT_SEND);
      expect([...(await sentTo(lena)), ...(await sentTo(noah))]).toEqual([]);
    });

    it("isn't for a stranger", async () => {
      const { lena, noah, friendship } = await pair();
      const stranger = await player("Sam");
      const notFound = { statusCode: 404, extra: { code: "NO_FRIEND" } };
      await expect(send(stranger, friendship)).rejects.toMatchObject(notFound);
      await expect(send(stranger, "nothing")).rejects.toMatchObject(notFound);
      expect([...(await sentTo(lena)), ...(await sentTo(noah))]).toEqual([]);
    });
  });

  describe("opening", () => {
    const open = ({ actor }: Player, id: string) =>
      prisma.$transaction((tx) => packs.openGiftPayload(tx, actor, { key: `friend:${id}` }));
    const me = ({ actor }: Player) => mePayload(actor.isGuest, actor.userId);
    const shown = ({ masks }: Awaited<ReturnType<typeof open>>) =>
      masks.map((m) => [m.mask_id, m.color, m.rarity, m.is_new, m.final_level_after]);

    async function waiting(options?: Parameters<typeof player>[1]) {
      const [lena, noah] = [await player("Lena", options), await player("Noah")];
      const friendship = await befriend(noah, lena);
      await send(noah, friendship);
      const [{ id }] = await sentTo(lena);
      return { lena, noah, friendship, id };
    }

    it.each([
      ["a guest", true],
      ["a signed-in player", false],
    ])("gives %s the same masks once, however often it's asked for", async (_, isGuest) => {
      const { lena, id } = await waiting({ isGuest });
      await me(lena);
      const [first, second] = await together(
        prisma,
        lena.id,
        () => open(lena, id),
        () => open(lena, id),
      );
      expect(first.masks).toHaveLength(2);
      expect(shown(second)).toEqual(shown(first));
      expect(shown(await open(lena, id))).toEqual(shown(first));

      const masks = await prisma.userMask.findMany({ where: { userId: lena.id } });
      expect(masks.reduce((sum, mask) => sum + mask.ownedCount, 0)).toBe(3);
      expect(await prisma.packOpen.findMany({ where: { userId: lena.id } })).toMatchObject([
        { packId: "friend_pack_v1" },
      ]);
      const progress = await prisma.userPackProgress.findFirstOrThrow({ where: { userId: lena.id } });
      expect(progress).toMatchObject({ fractionalUnits: PACK_UNITS_PER_PACK, pityCounter: 0 });
      const { friend_packs, gifts } = await me(lena);
      expect(friend_packs).toEqual({ waiting: [], opened: 1 });
      expect(gifts.opened).toBe(0);
    });

    it("is refused to anyone else, and the pack still waits", async () => {
      const { lena, noah, id } = await waiting();
      await expect(open(noah, id)).rejects.toMatchObject({ extra: { code: NO_GIFT } });
      expect(await prisma.packOpen.count({ where: { userId: noah.id } })).toBe(0);
      expect((await me(lena)).friend_packs.waiting).toHaveLength(1);
    });

    it("shows the name they had when they sent it, also once they're removed", async () => {
      const { lena, noah, friendship, id } = await waiting();
      await friends.saveFriendName(noah.actor, "Somebody Else");
      await friends.removeFriend(lena.actor, friendship);
      expect((await me(lena)).friend_packs.waiting).toEqual([
        { key: `friend:${id}`, kind: "pack", from: "Noah" },
      ]);
      expect((await open(lena, id)).masks).toHaveLength(2);
    });

    it("comes oldest first", async () => {
      const { lena, id } = await waiting();
      await received(lena, 1, hoursAgo(5));
      const { friend_packs } = await me(lena);
      expect(friend_packs.waiting.map(({ from }) => from)).toEqual(["Someone", "Noah"]);
      expect(friend_packs.waiting[1].key).toBe(`friend:${id}`);
    });

    it("never sends a player's id to the browser", async () => {
      const { lena, noah } = await waiting();
      const answer = JSON.stringify(await me(lena));
      for (const { id, actor } of [lena, noah]) {
        expect(answer).not.toContain(id);
        expect(answer).not.toContain(actor.userId);
      }
    });
  });
});
