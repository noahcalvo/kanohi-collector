import type { Prisma } from "@prisma/client";
import { openPackForUser } from "@/lib/engine";
import { log } from "@/lib/logger";
import { isLook } from "@/lib/packs/look";
import { releasePackOpen, replayPackOpen, reservePackOpen } from "@/lib/packs/reserve";
import { createPrismaStore } from "@/lib/store/prismaStore";
import type { LookChoice, PackAnswer } from "@/lib/types";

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

  // 2) Simple per-user rate limit (best-effort): reject burst spam.
  // Throwing here or below rolls the claim back too.
  const windowStart = new Date(Date.now() - PER_USER_RATE_LIMIT_WINDOW_MS);
  const recent = await tx.packOpen.findFirst({
    where: {
      userId: user.id,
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
  await tx.packOpenPull.createMany({
    data: openResult.masks.map((m, idx) => ({
      packOpenId,
      idx,
      maskId: m.mask_id,
      rarity: m.rarity,
      color: m.color,
      isNew: m.is_new,
      wasColorNew: m.was_color_new,
      essenceAwarded: m.essence_awarded,
      essenceRemaining: m.essence_remaining,
      finalEssenceRemaining: m.final_essence_remaining,
      levelBefore: m.level_before,
      levelAfter: m.level_after,
      finalLevelAfter: m.final_level_after,
      unlockedColors: m.unlocked_colors,
    })),
  });
  await tx.packOpen.update({
    where: { id: packOpenId },
    data: { pityCounterAfter: openResult.pity_counter },
  });

  return openResult;
}
