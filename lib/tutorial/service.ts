import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { grantStarterMask, openTutorialCommonsOnlyPack } from "@/lib/engine";
import { replayPackOpen, reservePackOpen } from "@/lib/packs/reserve";
import type { GameStore } from "@/lib/store/gameStore";
import { createPrismaStore } from "@/lib/store/prismaStore";
import { pendingScenes } from "@/lib/story/scenes";
import {
  computeTutorialStateForResponse,
  lockTutorialProgress,
  upsertTutorialProgress,
} from "@/lib/tutorial/server";
import {
  getStarterMaskRenderInfo,
  isStarterMaskId,
  STARTER_MASK_IDS,
  type StarterMaskId,
} from "@/lib/tutorial/starterMasks";
import { computeNextStep } from "@/lib/tutorial/stepEngine";
import type { CompanyMember, Scene } from "@/lib/types";

const TUTORIAL_STARTER_PACK_ID = "tutorial_starter_pack_v1";

export type TutorialActor = {
  isGuest: boolean;
  userId: string;
};

async function getOrCreateTutorialUser(
  tx: Prisma.TransactionClient,
  actor: TutorialActor,
) {
  const store = createPrismaStore(tx);
  const user = await store.getOrCreateUser(actor.isGuest, actor.userId);
  return { store, user };
}

/** Who is with the player, and the scenes to play before the tutorial goes on. */
export async function tutorialStory(
  userId: string,
  reviewMode: boolean,
  store: GameStore,
): Promise<{ company: CompanyMember[]; scenes: Scene[] }> {
  const company = await store.getCompany(userId);
  // Playing a finished tutorial again brings nobody. Anything still waiting plays on Home.
  const scenes = reviewMode ? [] : pendingScenes(await store.getStoryEntries(userId));
  return { company, scenes };
}

export async function getTutorialProgressPayload(
  tx: Prisma.TransactionClient,
  actor: TutorialActor,
  tutorialKey: string,
) {
  const { store, user } = await getOrCreateTutorialUser(tx, actor);
  const progress = await upsertTutorialProgress(tx, {
    userId: user.id,
    tutorialKey,
  });
  const state = computeTutorialStateForResponse(progress, actor.isGuest);

  return {
    is_guest: actor.isGuest,
    ...state,
    ...(await tutorialStory(user.id, state.review_mode, store)),
  };
}

export async function advanceTutorialPayload(
  tx: Prisma.TransactionClient,
  actor: TutorialActor,
  tutorialKey: string,
) {
  const { user } = await getOrCreateTutorialUser(tx, actor);

  const base = await upsertTutorialProgress(tx, {
    userId: user.id,
    tutorialKey,
  });
  await lockTutorialProgress(tx, base.id);

  const locked = await (tx as any).tutorialProgress.findUniqueOrThrow({
    where: { id: base.id },
  });

  const reviewMode = Boolean(locked.completedAt);
  const rareGranted = Boolean(locked.rareMaskGrantedAt);
  const packOpened = Boolean(locked.starterPackOpenedAt);

  const effective = computeTutorialStateForResponse(locked, actor.isGuest);
  const computedNextStep = computeNextStep(effective.effective_step, {
    isGuest: actor.isGuest,
    reviewMode,
    rareGranted,
    packOpened,
  });

  const nextStep =
    reviewMode && effective.effective_step === "CHOOSE_RARE_MASK"
      ? "OPEN_STARTER_PACK"
      : computedNextStep;

  const now = new Date();
  const updates: any = {
    currentStep: nextStep,
  };

  if (nextStep === "ACCOUNT_PROMPT" && actor.isGuest) {
    if (!locked.accountPromptShownAt) updates.accountPromptShownAt = now;
  }

  const updated = await (tx as any).tutorialProgress.update({
    where: { id: locked.id },
    data: updates,
  });

  return {
    is_guest: actor.isGuest,
    ...computeTutorialStateForResponse(updated, actor.isGuest),
    next_step: nextStep,
  };
}

export async function claimRareMaskPayload(
  tx: Prisma.TransactionClient,
  actor: TutorialActor,
  tutorialKey: string,
  selectionMaskId: string,
) {
  const { store, user } = await getOrCreateTutorialUser(tx, actor);

  const base = await upsertTutorialProgress(tx, {
    userId: user.id,
    tutorialKey,
  });
  await lockTutorialProgress(tx, base.id);

  const locked = await (tx as any).tutorialProgress.findUniqueOrThrow({
    where: { id: base.id },
  });

  if (locked.completedAt || locked.rareMaskGrantedAt) {
    const effective = computeTutorialStateForResponse(locked, actor.isGuest);
    return {
      is_guest: actor.isGuest,
      ...effective,
      next_step: effective.effective_step,
    };
  }

  if (!isStarterMaskId(selectionMaskId)) {
    throw new Error(
      `Invalid starter mask id: ${selectionMaskId}. Expected one of ${STARTER_MASK_IDS.join(",")}`,
    );
  }

  const choice = getStarterMaskRenderInfo(selectionMaskId as StarterMaskId);
  const grantColor = choice.originalColor;
  const now = new Date();

  await grantStarterMask(user.id, { mask_id: choice.maskId, color: grantColor }, store);

  const updated = await (tx as any).tutorialProgress.update({
    where: { id: locked.id },
    data: {
      rareMaskGrantedAt: now,
      rareMaskMaskId: choice.maskId,
      currentStep: "OPEN_STARTER_PACK",
    },
  });

  return {
    is_guest: actor.isGuest,
    granted: {
      mask_id: choice.maskId,
      name: choice.name,
      color: grantColor,
    },
    ...computeTutorialStateForResponse(updated, actor.isGuest),
    next_step: "OPEN_STARTER_PACK",
  };
}

export async function completeTutorialPayload(
  tx: Prisma.TransactionClient,
  actor: TutorialActor,
  tutorialKey: string,
) {
  const { user } = await getOrCreateTutorialUser(tx, actor);

  const base = await upsertTutorialProgress(tx, {
    userId: user.id,
    tutorialKey,
  });
  await lockTutorialProgress(tx, base.id);

  const locked = await (tx as any).tutorialProgress.findUniqueOrThrow({
    where: { id: base.id },
  });

  const firstTimeCompleted = locked.completedAt === null;

  const now = new Date();
  const updated = await (tx as any).tutorialProgress.update({
    where: { id: locked.id },
    data: {
      completedAt: locked.completedAt ?? now,
      currentStep: "INTRO_BIONICLE",
    },
  });

  return {
    is_guest: actor.isGuest,
    first_time_completed: firstTimeCompleted,
    ...computeTutorialStateForResponse(updated, actor.isGuest),
  };
}

export async function openTutorialStarterPackPayload(
  tx: Prisma.TransactionClient,
  actor: TutorialActor,
  tutorialKey: string,
) {
  const { store, user } = await getOrCreateTutorialUser(tx, actor);

  const base = await upsertTutorialProgress(tx, {
    userId: user.id,
    tutorialKey,
  });
  await lockTutorialProgress(tx, base.id);

  const progress = await (tx as any).tutorialProgress.findUniqueOrThrow({
    where: { id: base.id },
  });

  if (progress.completedAt) {
    // Review mode: do not open a real pack.
    return {
      is_guest: actor.isGuest,
      ...computeTutorialStateForResponse(progress, actor.isGuest),
      opened: false,
      results: null,
    };
  }

  const clientRequestId = progress.starterPackClientRequestId ?? randomUUID();
  const progressWithRequestId = progress.starterPackClientRequestId
    ? progress
    : await (tx as any).tutorialProgress.update({
        where: { id: progress.id },
        data: { starterPackClientRequestId: clientRequestId },
      });

  // Idempotency: PackOpen is keyed by (user_id, client_request_id).
  const key = { userId: user.id, clientRequestId };
  const seed = `${user.id}-${Date.now()}-${process.env.GLOBAL_SEED_SALT ?? "kanohi-server-salt"}-tutorial`;
  const packOpenId = await reservePackOpen(tx, {
    ...key,
    packId: TUTORIAL_STARTER_PACK_ID,
    seed,
  });

  if (!packOpenId) {
    const now = new Date();
    const updatedProgress = progressWithRequestId.starterPackOpenedAt
      ? progressWithRequestId
      : await (tx as any).tutorialProgress.update({
          where: { id: progressWithRequestId.id },
          data: {
            starterPackClientRequestId: clientRequestId,
            starterPackOpenedAt: now,
            currentStep: actor.isGuest ? "ACCOUNT_PROMPT" : "COMPLETE_REDIRECT",
            accountPromptShownAt:
              actor.isGuest && !progressWithRequestId.accountPromptShownAt
                ? now
                : progressWithRequestId.accountPromptShownAt,
          },
        });

    return {
      is_guest: actor.isGuest,
      ...computeTutorialStateForResponse(updatedProgress, actor.isGuest),
      opened: true,
      results: await replayPackOpen(tx, key),
    };
  }

  const openResult = await openTutorialCommonsOnlyPack(
    actor.isGuest,
    actor.userId,
    { seed, pulls: 2 },
    store,
  );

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

  const now = new Date();
  const updatedProgress = await (tx as any).tutorialProgress.update({
    where: { id: progress.id },
    data: {
      starterPackClientRequestId: clientRequestId,
      starterPackOpenedAt: now,
      currentStep: actor.isGuest ? "ACCOUNT_PROMPT" : "COMPLETE_REDIRECT",
      accountPromptShownAt:
        actor.isGuest && !progress.accountPromptShownAt
          ? now
          : progress.accountPromptShownAt,
    },
  });

  return {
    is_guest: actor.isGuest,
    ...computeTutorialStateForResponse(updatedProgress, actor.isGuest),
    opened: true,
    results: openResult,
  };
}
