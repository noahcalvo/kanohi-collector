import { randomUUID } from "crypto";
import type { CompanyMember as CompanyMemberRow, UserMask as UserMaskRow } from "@prisma/client";
import { inCastOrder, isCharacter } from "../company/cast";
import { EYE_COLOR_NAMES, eyeColorOf } from "../company/eyeColors";
import { readSets } from "../company/sets";
import { PACK_UNITS_PER_PACK } from "../constants";
import { prisma } from "../db/prisma";
import { readPromises, savedPromises } from "../packs/promises";
import { masks } from "../staticData";
import type {
  CharacterId,
  CompanyMember,
  EventRow,
  StoryEntry,
  User,
  UserMask,
  UserPackProgress,
  Worn,
} from "../types";
import type { GameStore } from "./gameStore";

type PrismaLike = typeof prisma;
type PrismaTx = Parameters<PrismaLike["$transaction"]>[0] extends (
  tx: infer T,
  ...args: any
) => any
  ? T
  : never;

function toUser(u: {
  id: string;
  createdAt: Date;
  eyeColor: string;
  updatedAt: Date;
  clerkId?: string | null;
}): User {
  return {
    id: u.id,
    username: u.id,
    created_at: u.createdAt,
    last_active_at: u.updatedAt,
    settings: {},
    eye_color: eyeColorOf(u.eyeColor),
    created_from_guest: false,
    clerk_id: u.clerkId ?? null,
  };
}

export function toUserMask(row: UserMaskRow): UserMask {
  const colors = row.unlockedColors ?? [];
  // Old rows omitted gray even when a player was wearing it. Make it explicit on the next save.
  const keepGray =
    row.legacyGray &&
    row.ownedCount > 0 &&
    !colors.includes("standard") &&
    masks.find((mask) => mask.mask_id === row.maskId)?.base_rarity !== "MYTHIC";
  return {
    id: row.id,
    user_id: row.userId,
    mask_id: row.maskId,
    owned_count: row.ownedCount,
    essence: row.essence,
    level: row.level,
    equipped_slot: row.equippedSlot,
    unlocked_colors: keepGray ? ["standard", ...colors] : colors,
    equipped_color: row.equippedColor,
    last_acquired_at: row.lastAcquiredAt,
  };
}

/** Everyone this version knows, in cast order. */
export function toCompany(rows: CompanyMemberRow[]): CompanyMember[] {
  return inCastOrder(
    rows
      .filter(({ character }) => isCharacter(character))
      .map(({ character, maskId, color }) => ({
        character: character as CharacterId,
        worn: maskId !== null && color !== null ? { mask_id: maskId, color } : null,
      })),
  );
}

function toUserPackProgress(row: any): UserPackProgress {
  return {
    user_id: row.userId,
    pack_id: row.packId,
    fractional_units: row.fractionalUnits,
    last_unit_ts: row.lastUnitTs,
    pity_counter: row.pityCounter,
    last_pack_claim_ts: row.lastPackClaimTs,
  };
}

export function createPrismaStore(
  client: PrismaLike | PrismaTx = prisma,
): GameStore {
  const store: GameStore = {
  async getOrCreateUser(kanohiId: boolean, id: string): Promise<User> {
    let user;
    if (kanohiId) {
      user = await client.user.upsert({
        where: { id: id },
        create: { id: id },
        update: {},
      });
    } else {
      // First loads run in parallel, so this has to be one atomic statement.
      // Prisma only uses ON CONFLICT when `update` is non-empty. Don't set a unique
      // column here: that locks the row against the foreign keys of other requests.
      user = await client.user.upsert({
        where: { clerkId: id },
        create: { id: randomUUID(), clerkId: id },
        update: { updatedAt: new Date() },
      });
    }

    // Ensure the default pack progress exists so new users can play immediately.
    // NOTE: Prisma `upsert` can still surface unique-constraint races under
    // concurrent first-load requests (e.g. account upgrade + page data fetch).
    // `createMany(..., skipDuplicates: true)` is safe and we don't need to update.
    await client.userPackProgress.createMany({
      data: [
        {
          userId: user.id,
          packId: "free_daily_v1",
          fractionalUnits: PACK_UNITS_PER_PACK,
          pityCounter: 0,
          lastUnitTs: new Date(),
          lastPackClaimTs: null,
        },
      ],
      skipDuplicates: true,
    });

    return toUser(user);
  },

  async saveEyeColor(userId, color) {
    // A page from an older version must not overwrite a color it doesn't know.
    await client.user.update({
      where: { id: userId, eyeColor: { in: EYE_COLOR_NAMES } },
      data: { eyeColor: color },
    });
  },

  async getUserMask(
    userId: string,
    maskId: string,
  ): Promise<UserMask | undefined> {
    const row = await client.userMask.findUnique({
      where: { userId_maskId: { userId, maskId } },
    });
    return row ? toUserMask(row) : undefined;
  },

  async getUserMasks(userId: string): Promise<UserMask[]> {
    const rows = await client.userMask.findMany({ where: { userId } });
    return rows.map(toUserMask);
  },

  async upsertUserMask(entry: UserMask): Promise<void> {
    await client.userMask.upsert({
      where: {
        userId_maskId: { userId: entry.user_id, maskId: entry.mask_id },
      },
      create: {
        id: entry.id || undefined,
        userId: entry.user_id,
        maskId: entry.mask_id,
        ownedCount: entry.owned_count,
        essence: entry.essence,
        level: entry.level,
        equippedSlot: entry.equipped_slot,
        legacyGray: false,
        unlockedColors: entry.unlocked_colors,
        equippedColor: entry.equipped_color,
        lastAcquiredAt: entry.last_acquired_at,
      },
      update: {
        ownedCount: entry.owned_count,
        essence: entry.essence,
        level: entry.level,
        equippedSlot: entry.equipped_slot,
        legacyGray: false,
        unlockedColors: entry.unlocked_colors,
        equippedColor: entry.equipped_color,
        lastAcquiredAt: entry.last_acquired_at,
      },
    });
  },

  async getUserPackProgress(
    userId: string,
    packId: string,
  ): Promise<UserPackProgress | undefined> {
    const row = await client.userPackProgress.findUnique({
      where: { userId_packId: { userId, packId } },
    });
    return row ? toUserPackProgress(row) : undefined;
  },

  async lockUserPackProgress(
    userId: string,
    packId: string,
  ): Promise<UserPackProgress | undefined> {
    // Prisma doesn't expose row locking in the query builder; use a raw query.
    // This must run inside a transaction to have any effect.
    const rows = await (client as any).$queryRaw<
      Array<{
        userId: string;
        packId: string;
        fractionalUnits: number;
        lastUnitTs: Date;
        pityCounter: number;
        lastPackClaimTs: Date | null;
      }>
    >`
      SELECT "userId", "packId", "fractionalUnits", "lastUnitTs", "pityCounter", "lastPackClaimTs"
      FROM "UserPackProgress"
      WHERE "userId" = ${userId} AND "packId" = ${packId}
      FOR UPDATE
    `;
    const row = rows?.[0];
    return row
      ? {
          user_id: row.userId,
          pack_id: row.packId,
          fractional_units: row.fractionalUnits,
          last_unit_ts: row.lastUnitTs,
          pity_counter: row.pityCounter,
          last_pack_claim_ts: row.lastPackClaimTs,
        }
      : undefined;
  },

  async upsertUserPackProgress(progress: UserPackProgress): Promise<void> {
    await client.userPackProgress.upsert({
      where: {
        userId_packId: { userId: progress.user_id, packId: progress.pack_id },
      },
      create: {
        userId: progress.user_id,
        packId: progress.pack_id,
        fractionalUnits: progress.fractional_units,
        lastUnitTs: progress.last_unit_ts,
        pityCounter: progress.pity_counter,
        lastPackClaimTs: progress.last_pack_claim_ts,
      },
      update: {
        fractionalUnits: progress.fractional_units,
        lastUnitTs: progress.last_unit_ts,
        pityCounter: progress.pity_counter,
        lastPackClaimTs: progress.last_pack_claim_ts,
      },
    });
  },

  async getWaitingLook(userId: string, packId: string): Promise<string[]> {
    const row = await client.userPackProgress.findUnique({
      where: { userId_packId: { userId, packId } },
      select: { waitingLook: true },
    });
    return row?.waitingLook ?? [];
  },

  async saveWaitingLook(
    userId: string,
    packId: string,
    maskIds: string[],
    promised?: (string | null)[],
  ): Promise<void> {
    await client.userPackProgress.update({
      where: { userId_packId: { userId, packId } },
      data: { waitingLook: maskIds, waitingColors: promised ? savedPromises(maskIds, promised) : [] },
    });
  },

  async getPromisedColors(userId: string, packId: string): Promise<(string | null)[]> {
    const row = await client.userPackProgress.findUnique({
      where: { userId_packId: { userId, packId } },
      select: { waitingLook: true, waitingColors: true },
    });
    return readPromises(row?.waitingLook ?? [], row?.waitingColors ?? []);
  },

  async clearStrayPromises(userId: string, packId: string): Promise<void> {
    await client.userPackProgress.updateMany({
      where: {
        userId,
        packId,
        waitingLook: { isEmpty: true },
        waitingColors: { isEmpty: false },
      },
      data: { waitingColors: [] },
    });
  },

  async getExploring(userId: string, packId: string): Promise<string | null> {
    const row = await client.userPackProgress.findUnique({
      where: { userId_packId: { userId, packId } },
      select: { exploring: true },
    });
    return row?.exploring ?? null;
  },

  async saveExploring(userId: string, packId: string, region: string | null): Promise<void> {
    await client.userPackProgress.update({
      where: { userId_packId: { userId, packId } },
      data: { exploring: region },
    });
  },

  async getFavoriteMasks(userId: string, packId: string): Promise<string[]> {
    const row = await client.userPackProgress.findUnique({
      where: { userId_packId: { userId, packId } },
      select: { favoriteMasks: true },
    });
    return row?.favoriteMasks ?? [];
  },

  async saveFavoriteMasks(userId: string, packId: string, maskIds: string[]): Promise<void> {
    await client.userPackProgress.update({
      where: { userId_packId: { userId, packId } },
      data: { favoriteMasks: maskIds },
    });
  },

  async getCompany(userId: string): Promise<CompanyMember[]> {
    return toCompany(await client.companyMember.findMany({ where: { userId } }));
  },

  async getUnknownWorn(userId: string): Promise<Worn[]> {
    const rows = await client.companyMember.findMany({ where: { userId } });
    return rows.reduce<Worn[]>(
      (list, { character, maskId, color }) =>
        !isCharacter(character) && maskId !== null && color !== null
          ? [...list, { mask_id: maskId, color }]
          : list,
      [],
    );
  },

  async saveCompanyMember(userId: string, { character, worn }: CompanyMember): Promise<void> {
    const wearing = { maskId: worn?.mask_id ?? null, color: worn?.color ?? null };
    await client.companyMember.upsert({
      where: { userId_character: { userId, character } },
      create: { userId, character, ...wearing },
      update: wearing,
    });
  },

  async getSavedSets(userId: string): Promise<(CompanyMember[] | null)[]> {
    return readSets(await client.savedSet.findMany({ where: { userId } }));
  },

  async saveSavedSet(userId: string, place: number, set: CompanyMember[]): Promise<void> {
    const worn = set.map((member) => ({
      character: member.character,
      worn: member.worn && { mask_id: member.worn.mask_id, color: member.worn.color },
    }));
    await client.savedSet.upsert({
      where: { userId_place: { userId, place } },
      create: { userId, place, worn },
      update: { worn },
    });
  },

  async getStoryEntries(userId: string): Promise<StoryEntry[]> {
    const rows = await client.storyEntry.findMany({ where: { userId } });
    return rows.map((row) => ({
      key: row.key,
      reached_at: row.reachedAt,
      seen_at: row.seenAt,
      gift_opened_at: row.giftOpenedAt,
    }));
  },

  async addStoryEntries(userId: string, keys: string[], reachedAt: Date | null): Promise<number> {
    if (keys.length === 0) return 0;
    const { count } = await client.storyEntry.createMany({
      data: keys.map((key) => ({ userId, key, reachedAt })),
      skipDuplicates: true,
    });
    return count;
  },

  async markStorySeen(userId: string, keys: string[], at: Date): Promise<void> {
    await client.storyEntry.updateMany({
      where: { userId, key: { in: keys }, seenAt: null },
      data: { seenAt: at },
    });
  },

  async markGiftOpened(userId: string, key: string, at: Date): Promise<boolean> {
    const { count } = await client.storyEntry.updateMany({
      where: { userId, key, giftOpenedAt: null },
      data: { giftOpenedAt: at },
    });
    return count === 1;
  },

  async getFriendPacks(userId: string) {
    const [waiting, opened] = await Promise.all([
      client.friendPack.findMany({
        where: { receiverId: userId, openedAt: null },
        orderBy: [{ sentAt: "asc" }, { id: "asc" }],
        select: { id: true, senderName: true },
      }),
      client.friendPack.count({ where: { receiverId: userId, openedAt: { not: null } } }),
    ]);
    return { waiting: waiting.map(({ id, senderName }) => ({ id, from: senderName })), opened };
  },

  async markFriendPackOpened(userId: string, id: string, at: Date): Promise<boolean> {
    const { count } = await client.friendPack.updateMany({
      where: { id, receiverId: userId, openedAt: null },
      data: { openedAt: at },
    });
    return count === 1;
  },

  async atomically<T>(work: (store: GameStore) => Promise<T>): Promise<T> {
    // A client that's already inside a transaction has no $transaction.
    const { $transaction } = client as Partial<PrismaLike>;
    if (!$transaction) return work(store);
    return (client as PrismaLike).$transaction((tx) => work(createPrismaStore(tx)));
  },

  async appendEvent(evt: EventRow): Promise<void> {
    await client.eventRow.create({
      data: {
        eventId: evt.event_id || randomUUID(),
        userId: evt.user_id ?? "none",
        type: evt.type,
        payload: evt.payload as any,
        timestamp: evt.timestamp,
      },
    });
  },

  async getEventTimes(userId: string, type: string, since: Date): Promise<Date[]> {
    const rows = await client.eventRow.findMany({
      where: { userId, type, timestamp: { gt: since } },
      select: { timestamp: true },
    });
    return rows.map((row) => row.timestamp);
  },

  async countEvents(userId: string, type: string): Promise<number> {
    return client.eventRow.count({ where: { userId, type } });
  },
  };
  return store;
}

export const prismaStore: GameStore = createPrismaStore(prisma);
