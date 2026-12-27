import { describe, it, expect } from "vitest";
import { formatBuffValue, getBuffDescription } from "../lib/clientConstants";
import { masks } from "../lib/staticData";

const maskById = (id: string) => {
  const mask = masks.find((m) => m.mask_id === id);
  if (!mask) throw new Error(`mask ${id} missing`);
  return mask;
};

describe("masks with unbuilt powers", () => {
  it.each(["INSPECTION", "FRIEND_BONUS"] as const)("%s says it has no power yet", (buff) => {
    expect(formatBuffValue(buff, 0.5)).toBe("No power yet");
    expect(formatBuffValue(buff, 0)).toBe("No power yet");
  });

  it("explains what is missing", () => {
    expect(getBuffDescription("INSPECTION")).toBe(
      "Pack inspection isn't available yet, so equipping this mask does nothing for now.",
    );
    expect(getBuffDescription("FRIEND_BONUS")).toBe(
      "Friend bonuses aren't available yet, so equipping this mask does nothing for now.",
    );
  });

  it("does not promise the powers in mask descriptions", () => {
    // Akaku (5) is a starter mask; Vahi (13) is the Mythic friend-bonus mask.
    expect(maskById("5").description).toBe(
      "Great Mask of X-Ray Vision. Its power isn't available yet.",
    );
    expect(maskById("13").description).toBe(
      "The Legendary Mask of Time. Its power isn't available yet.",
    );
  });

  it("still formats working powers", () => {
    expect(formatBuffValue("PROTODERMIS", 0.1)).toBe("+10.0% protodermis");
  });
});
