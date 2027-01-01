import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../app/lib/fetchJson";
import { askingAboutPacks } from "../app/lib/packLoss";

const wouldLose = (excess_packs: number) =>
  new ApiError(
    "no",
    409,
    { code: "PACK_STORAGE_TRIM_CONFIRM", next_pack_cap: 3, stored_packs: 3 + excess_packs, excess_packs },
    null,
  );
/** Saves unless it would cost packs and nobody has agreed. */
const costing = (excess: number) =>
  vi.fn(async (confirmed: boolean) => {
    if (!confirmed) throw wouldLose(excess);
  });
const answers = (yes: boolean) => {
  const confirm = vi.fn((_question: string) => yes);
  vi.stubGlobal("window", { confirm });
  return confirm;
};
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a change that would cost stored packs", () => {
  it("asks nothing if it costs none", async () => {
    const confirm = answers(false);
    const save = vi.fn(async () => {});
    expect(await askingAboutPacks(save)).toBe(true);
    expect(save.mock.calls).toEqual([[false]]);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("asks once, and saves after a yes", async () => {
    const confirm = answers(true);
    const save = costing(2);
    expect(await askingAboutPacks(save)).toBe(true);
    expect(save.mock.calls).toEqual([[false], [true]]);
    expect(confirm.mock.calls).toEqual([
      [
        "This will reduce your pack storage to 3. You currently have 5 packs saved.\n\nIf you continue, you'll lose 2 packs.",
      ],
    ]);
  });

  it("saves nothing after a no", async () => {
    const confirm = answers(false);
    const save = costing(1);
    expect(await askingAboutPacks(save)).toBe(false);
    expect(save).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toMatch(/you'll lose 1 pack\.$/);
  });

  it("passes on any other error without asking", async () => {
    const confirm = answers(true);
    const taken = new ApiError("Tahu is wearing the red one.", 409, {}, null);
    await expect(askingAboutPacks(() => Promise.reject(taken))).rejects.toBe(taken);
    expect(confirm).not.toHaveBeenCalled();
  });
});
