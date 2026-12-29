import type { Prisma } from "@prisma/client";
import { GIFT_PACK_IDS, TIME_PACK_ID } from "@/lib/constants";
import { openGiftForUser, openPackForUser, openTimePackForUser } from "@/lib/engine";
import { log } from "@/lib/logger";
import { isLook } from "@/lib/packs/look";
import {
  releasePackOpen,
  replayPackOpen,
  reservePackOpen,
  savePulls,
} from "@/lib/packs/reserve";
import { createPrismaStore } from "@/lib/store/prismaStore";
import { giftOf } from "@/lib/story/entries";
import type { LookChoice, OpenResult, PackAnswer } from "@/lib/types";

export type PackActor = {
  isGuest: boolean;
  userId: string;
};

const PER_USER_RATE_LIMIT_WINDOW_MS = 1_000;

export async function openPackPayload(
  tx: Prisma.TransactionClient,
  actor: PackActor,
  args: {
    packId: string;
    clientRequestId: string;
    requestId?: string;
    canLook?: boolean;
    choice?: LookChoice;
  },
): Promise<PackAnswer> {
  const store = createPrismaStore(tx);
  const user = await store.getOrCreateUser(actor.isGuest, actor.userId);

  // 1) Claim the idempotency key. If it already opened a pack, replay that one.
  // This comes before the rate limit, so a retry is never limited by its own pack.
  // Seed is server-generated; stored for audit/debug.
  const key = { userId: user.id, clientRequestId: args.clientRequestId };
  const seed = `${user.id}-${Date.now()}-${process.env.GLOBAL_SEED_SALT ?? "kanohi-server-salt"}`;
  const packOpenId = await reservePackOpen(tx, { ...key, packId: args.packId, seed });
  if (!packOpenId) {
    log.info("[packOpen] replaying an opened pack", { requestId: args.requestId });
    return replayPackOpen(tx, key);
  }

  // 2) Simple per-user rate limit (best-effort): reject burst spam. Gifts don't
  // count, as each opens only once anyway.
  // Throwing here or below rolls the claim back too.
  const windowStart = new Date(Date.now() - PER_USER_RATE_LIMIT_WINDOW_MS);
  const recent = await tx.packOpen.findFirst({
    where: {
      userId: user.id,
      packId: args.packId,
      id: { not: packOpenId },
      createdAt: { gt: windowStart },
    },
    select: { id: true },
  });
  if (recent) {
    throw Object.assign(new Error("Too many requests"), { statusCode: 429 });
  }

  // 3) Run the server-side draw + persistence using the same transaction.
  const openResult = await openPackForUser(
    user,
    args.packId,
    { seed, canLook: args.canLook, choice: args.choice },
    store,
  );
  // Nothing was opened, so there is nothing to replay: the choice comes with this same id.
  if (isLook(openResult)) {
    await releasePackOpen(tx, packOpenId);
    return openResult;
  }

  // 4) Persist pulls for deterministic replay.
  await savePulls(tx, packOpenId, openResult);

  return openResult;
}

/**
 * Opens a gift. Its key is also its request id, so asking again always gives the
 * same pack. The other route only takes UUIDs, so the two can't mix.
 */
export async function openGiftPayload(
  tx: Prisma.TransactionClient,
  actor: PackActor,
  args: { key: string; requestId?: string },
): Promise<OpenResult> {
  const store = createPrismaStore(tx);
  const user = await store.getOrCreateUser(actor.isGuest, actor.userId);

  const kind = giftOf(args.key);
  const seed = `${user.id}-${Date.now()}-${process.env.GLOBAL_SEED_SALT ?? "kanohi-server-salt"}-${args.key}`;
  // Nothing to claim without a gift. The draw below says so.
  if (!kind) return openGiftForUser(user, args.key, { seed }, store);

  const key = { userId: user.id, clientRequestId: `gift:${args.key}` };
  const packOpenId = await reservePackOpen(tx, { ...key, packId: GIFT_PACK_IDS[kind], seed });
  if (!packOpenId) {
    log.info("[packOpen] replaying an opened gift", { requestId: args.requestId });
    return replayPackOpen(tx, key);
  }

  const openResult = await openGiftForUser(user, args.key, { seed }, store);
  await savePulls(tx, packOpenId, openResult);
  return openResult;
}

/** Calls time forward. How often is limited by Vahi's level, so nothing else has to. */
export async function openTimePayload(
  tx: Prisma.TransactionClient,
  actor: PackActor,
  args: { clientRequestId: string; requestId?: string },
): Promise<OpenResult> {
  const store = createPrismaStore(tx);
  const user = await store.getOrCreateUser(actor.isGuest, actor.userId);

  const key = { userId: user.id, clientRequestId: args.clientRequestId };
  const seed = `${user.id}-${Date.now()}-${process.env.GLOBAL_SEED_SALT ?? "kanohi-server-salt"}-time`;
  const packOpenId = await reservePackOpen(tx, { ...key, packId: TIME_PACK_ID, seed });
  if (!packOpenId) {
    log.info("[packOpen] replaying a pack called forward", { requestId: args.requestId });
    return replayPackOpen(tx, key);
  }

  const openResult = await openTimePackForUser(user, { seed }, store);
  await savePulls(tx, packOpenId, openResult);
  return openResult;
}
