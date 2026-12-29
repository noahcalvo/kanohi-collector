import type { TutorialStep } from "./constants";

export type TutorialProgressLike = {
  currentStep: TutorialStep;
  completedAt: Date | null;
  rareMaskGrantedAt: Date | null;
  starterPackOpenedAt: Date | null;
};

export type EffectiveTutorialState = {
  effectiveStep: TutorialStep;
  reviewMode: boolean;
  canGrantRareMask: boolean;
  starterPackOpened: boolean;
};

const ORDER: readonly TutorialStep[] = [
  "INTRO_BIONICLE",
  "INTRO_MASKS_PURPOSE",
  "CHOOSE_RARE_MASK",
  "OPEN_STARTER_PACK",
  "ACCOUNT_PROMPT",
  "COMPLETE_REDIRECT",
];

function nextInOrder(step: TutorialStep): TutorialStep {
  const idx = ORDER.indexOf(step);
  if (idx < 0) return "INTRO_BIONICLE";
  return ORDER[Math.min(idx + 1, ORDER.length - 1)];
}

function indexOfStep(step: TutorialStep): number {
  const idx = ORDER.indexOf(step);
  return idx < 0 ? 0 : idx;
}

function clampToValidStep(
  step: TutorialStep,
  opts: {
    reviewMode: boolean;
    rareGranted: boolean;
    packOpened: boolean;
  },
): TutorialStep {
  // Nobody is asked for an account here anymore. Saved progress can still be at this step.
  const cur = step === "ACCOUNT_PROMPT" ? "COMPLETE_REDIRECT" : step;

  // In review mode, we still allow visiting every step, but grant steps become non-granting.
  if (opts.reviewMode) return cur;

  // Non-review mode: do not allow progressing past required actions.
  // If the user somehow ends up after the gating step (e.g. they exited mid-tutorial),
  // we "rewind" their effective step back to the earliest incomplete gate. Granting
  // steps that are done are skipped.
  const curIdx = indexOfStep(cur);
  if (curIdx < indexOfStep("CHOOSE_RARE_MASK")) return cur;
  if (!opts.rareGranted) return "CHOOSE_RARE_MASK";
  if (!opts.packOpened) return "OPEN_STARTER_PACK";
  return "COMPLETE_REDIRECT";
}

export function computeEffectiveTutorialState(
  progress: TutorialProgressLike,
): EffectiveTutorialState {
  const reviewMode = Boolean(progress.completedAt);
  const rareGranted = Boolean(progress.rareMaskGrantedAt);
  const packOpened = Boolean(progress.starterPackOpenedAt);

  const baseStep: TutorialStep = progress.currentStep;

  const effectiveStep = clampToValidStep(baseStep, {
    reviewMode,
    rareGranted,
    packOpened,
  });

  return {
    effectiveStep,
    reviewMode,
    canGrantRareMask: !reviewMode && !rareGranted,
    starterPackOpened: packOpened,
  };
}

export function computeNextStep(
  current: TutorialStep,
  opts: {
    reviewMode: boolean;
    rareGranted: boolean;
    packOpened: boolean;
  },
): TutorialStep {
  // Guardrails: don't let callers advance past gating steps unless satisfied or review mode.
  if (!opts.reviewMode) {
    if (current === "CHOOSE_RARE_MASK" && !opts.rareGranted) return current;
    if (current === "OPEN_STARTER_PACK" && !opts.packOpened) return current;
  }

  const next = nextInOrder(current);
  return clampToValidStep(next, {
    reviewMode: opts.reviewMode,
    rareGranted: opts.rareGranted,
    packOpened: opts.packOpened,
  });
}

/**
 * Whether to finish the tutorial and go Home. The step is already COMPLETE_REDIRECT
 * when the starter pack arrives, so an open pack dialog holds it
 * back, and so do the friends who arrive after it.
 */
export function shouldCompleteTutorial(state: {
  step: TutorialStep;
  packDialogOpen: boolean;
  sceneShowing: boolean;
  alreadyStarted: boolean;
}): boolean {
  return (
    state.step === "COMPLETE_REDIRECT" &&
    !state.packDialogOpen &&
    !state.sceneShowing &&
    !state.alreadyStarted
  );
}
