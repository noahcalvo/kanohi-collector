import { describe, expect, it } from "vitest";
import type { TutorialStep } from "../lib/tutorial/constants";
import {
  computeEffectiveTutorialState,
  computeNextStep,
  shouldCompleteTutorial,
} from "../lib/tutorial/stepEngine";

function progress(overrides?: Partial<any>) {
  return {
    currentStep: "INTRO_BIONICLE" as TutorialStep,
    completedAt: null,
    rareMaskGrantedAt: null,
    starterPackOpenedAt: null,
    accountPromptShownAt: null,
    ...overrides,
  };
}

describe("tutorial step engine", () => {
  it("respects currentStep when completed (review mode)", () => {
    const state = computeEffectiveTutorialState(
      progress({ completedAt: new Date(), currentStep: "INTRO_BIONICLE" }),
      true,
    );
    expect(state.reviewMode).toBe(true);
    expect(state.effectiveStep).toBe("INTRO_BIONICLE");
    expect(state.canGrantRareMask).toBe(false);
  });

  it("auto-skips CHOOSE_RARE_MASK if already granted", () => {
    const state = computeEffectiveTutorialState(
      progress({
        currentStep: "CHOOSE_RARE_MASK",
        rareMaskGrantedAt: new Date(),
      }),
      true,
    );
    expect(state.effectiveStep).toBe("OPEN_STARTER_PACK");
  });

  it("auto-skips OPEN_STARTER_PACK if already opened", () => {
    const state = computeEffectiveTutorialState(
      progress({
        currentStep: "OPEN_STARTER_PACK",
        rareMaskGrantedAt: new Date(),
        starterPackOpenedAt: new Date(),
      }),
      true,
    );
    expect(state.effectiveStep).toBe("ACCOUNT_PROMPT");
  });

  it("skips ACCOUNT_PROMPT for registered users", () => {
    const state = computeEffectiveTutorialState(
      progress({
        currentStep: "ACCOUNT_PROMPT",
        rareMaskGrantedAt: new Date(),
        starterPackOpenedAt: new Date(),
      }),
      false,
    );
    expect(state.effectiveStep).toBe("COMPLETE_REDIRECT");
  });

  it("does not advance past gating step when not satisfied", () => {
    const next = computeNextStep("CHOOSE_RARE_MASK", {
      isGuest: true,
      reviewMode: false,
      rareGranted: false,
      packOpened: false,
    });
    expect(next).toBe("CHOOSE_RARE_MASK");
  });
});

describe("shouldCompleteTutorial", () => {
  const signedInPackOpened = {
    step: "COMPLETE_REDIRECT",
    packDialogOpen: true,
    sceneShowing: false,
    alreadyStarted: false,
  } as const;

  it("waits while the pack dialog is open, so the reveal is seen", () => {
    expect(shouldCompleteTutorial(signedInPackOpened)).toBe(false);
  });

  it("goes ahead once the dialog is closed, and only once", () => {
    expect(shouldCompleteTutorial({ ...signedInPackOpened, packDialogOpen: false })).toBe(true);
    expect(
      shouldCompleteTutorial({ ...signedInPackOpened, packDialogOpen: false, alreadyStarted: true }),
    ).toBe(false);
  });

  it("waits until everyone the pack brought has arrived", () => {
    const arriving = { ...signedInPackOpened, packDialogOpen: false, sceneShowing: true };
    expect(shouldCompleteTutorial(arriving)).toBe(false);
    expect(shouldCompleteTutorial({ ...arriving, sceneShowing: false })).toBe(true);
  });

  it.each(["OPEN_STARTER_PACK", "ACCOUNT_PROMPT"] as const)("does nothing on %s", (step) => {
    expect(
      shouldCompleteTutorial({
        step,
        packDialogOpen: false,
        sceneShowing: false,
        alreadyStarted: false,
      }),
    ).toBe(false);
  });
});
