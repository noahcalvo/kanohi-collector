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
    ...overrides,
  };
}

describe("tutorial step engine", () => {
  it("respects currentStep when completed (review mode)", () => {
    const state = computeEffectiveTutorialState(
      progress({ completedAt: new Date(), currentStep: "INTRO_BIONICLE" }),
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
    );
    expect(state.effectiveStep).toBe("OPEN_STARTER_PACK");
  });

  const collected = { rareMaskGrantedAt: new Date(), starterPackOpenedAt: new Date() };

  it("goes Home once the starter pack is opened, without asking for an account", () => {
    const state = computeEffectiveTutorialState(
      progress({ ...collected, currentStep: "OPEN_STARTER_PACK" }),
    );
    expect(state.effectiveStep).toBe("COMPLETE_REDIRECT");
    const next = { rareGranted: true, packOpened: true };
    expect(computeNextStep("OPEN_STARTER_PACK", { ...next, reviewMode: false })).toBe(
      "COMPLETE_REDIRECT",
    );
    expect(computeNextStep("OPEN_STARTER_PACK", { ...next, reviewMode: true })).toBe(
      "COMPLETE_REDIRECT",
    );
  });

  it("lets someone finish who stopped at the old account prompt, with nothing left to grant", () => {
    const state = computeEffectiveTutorialState(
      progress({ ...collected, currentStep: "ACCOUNT_PROMPT" }),
    );
    expect(state.effectiveStep).toBe("COMPLETE_REDIRECT");
    expect(state.canGrantRareMask).toBe(false);
    expect(state.starterPackOpened).toBe(true);
  });

  it("doesn't let anyone skip what they haven't collected from there", () => {
    const at = (over: object) =>
      computeEffectiveTutorialState(progress({ currentStep: "ACCOUNT_PROMPT", ...over }))
        .effectiveStep;
    expect(at({})).toBe("CHOOSE_RARE_MASK");
    expect(at({ rareMaskGrantedAt: new Date() })).toBe("OPEN_STARTER_PACK");
  });

  it("does not advance past gating step when not satisfied", () => {
    const next = computeNextStep("CHOOSE_RARE_MASK", {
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
