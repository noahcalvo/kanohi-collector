import { DAILY_PACK_ID } from "@/lib/constants";
import { prisma } from "@/lib/db/prisma";
import { readFavorites } from "@/lib/favorites";
import { friendCard } from "@/lib/friends/card";
import { showCode } from "@/lib/friends/code";
import { sendStates } from "@/lib/friends/sending";
import type { PackActor } from "@/lib/packs/service";
import { prismaStore, toCompany, toUserMask } from "@/lib/store/prismaStore";
import { NAMING_DAY } from "@/lib/story/memories";
import { syncStory } from "@/lib/story/sync";
import type { FriendsPayload } from "@/lib/types";

/**
 * The Friends page: a player's own name and code, and their friends, newest first. It takes the
 * same few queries for any number of friends, and only reads them, as they were last saved.
 */
export async function friendsPayload(actor: PackActor): Promise<FriendsPayload> {
  const { id: yourId, clerk_id } = await prismaStore.getOrCreateUser(actor.isGuest, actor.userId);
  const hasAccount = Boolean(clerk_id);
  // Yours is brought up to date, as it decides what you may see of them.
  const story = await syncStory(yourId, prismaStore, [], hasAccount);
  const you = await prisma.user.findUniqueOrThrow({
    where: { id: yourId },
    select: { friendName: true, friendCode: true },
  });

  const friendships = await prisma.friendship.findMany({
    where: { endedAt: null, OR: [{ userAId: yourId }, { userBId: yourId }] },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, userAId: true, userBId: true },
  });
  const friendOf = ({ userAId, userBId }: (typeof friendships)[number]) =>
    userAId === yourId ? userBId : userAId;
  const friendIds = friendships.map(friendOf);
  const players = await prisma.user.findMany({
    where: { id: { in: friendIds } },
    select: {
      id: true,
      friendName: true,
      eyeColor: true,
      createdAt: true,
      masks: true,
      company: true,
      packs: { where: { packId: DAILY_PACK_ID }, select: { favoriteMasks: true } },
    },
  });
  const now = new Date();
  const seenNamingDay = story.entries.some(({ key, seen_at }) => key === NAMING_DAY && seen_at);
  const stateOf = await sendStates(prisma, { id: yourId, hasAccount, seenNamingDay }, friendIds, now);

  return {
    name: you.friendName,
    code: you.friendCode && showCode(you.friendCode),
    can_add: story.masks.some(({ owned_count }) => owned_count > 0),
    friends: friendships.map((friendship) => {
      const friend = players.find(({ id }) => id === friendOf(friendship))!;
      return friendCard(
        {
          id: friendship.id,
          // Nobody has a friend without a name, and a name can't be taken away.
          name: friend.friendName!,
          since: friend.createdAt,
          eyeColor: friend.eyeColor,
          masks: friend.masks.map(toUserMask),
          company: toCompany(friend.company),
          favorites: readFavorites(friend.packs[0]?.favoriteMasks ?? []),
        },
        story,
        stateOf(friend.id),
        now,
      );
    }),
  };
}
