import { describe, expect, it } from "vitest";
import { ApiError } from "../app/lib/fetchJson";
import {
  afterFailedOpen,
  forgetChoice,
  isLookGone,
  type PackRequest,
} from "../app/lib/packRequest";
import { LOOK_GONE, NO_GIFT, NO_TIME, PACK_NOT_READY } from "../lib/clientConstants";
import type { LookChoice } from "../lib/types";

const lostConnection = new TypeError("Failed to fetch");
const answered = (status: number) => new ApiError("x", status, null, null);

describe("afterFailedOpen", () => {
  it.each([
    ["a lost connection", lostConnection],
    ["a 500", answered(500)],
    ["a 504", answered(504)],
    ["a 408", answered(408)],
  ])("keeps the id after %s, as the pack may be open", (_, err) => {
    expect(afterFailedOpen(null, "a", err)).toEqual({ id: "a", lost: true });
  });

  // The routes answer 400 for any error they don't recognise, so the id stays, but
  // there is no reason to tell the player a pack is waiting.
  it("keeps the id after a 400 without calling the pack lost", () => {
    expect(afterFailedOpen(null, "a", answered(400))).toEqual({ id: "a", lost: false });
  });

  it("still calls the pack lost if a retry gets an unexplained 400", () => {
    const kept: PackRequest = { id: "a", lost: true };
    expect(afterFailedOpen(kept, "a", answered(400))).toEqual(kept);
  });

  // The server looks for an opened pack first, so this means there isn't one.
  it.each([PACK_NOT_READY, NO_GIFT, NO_TIME])("stops calling the pack lost once the server says %s", (code) => {
    const err = new ApiError("x", 400, { code }, null);
    expect(afterFailedOpen({ id: "a", lost: true }, "a", err)).toEqual({ id: "a", lost: false });
  });

  it.each([401, 409, 429])("drops a new id that was rejected with %i", (status) => {
    expect(afterFailedOpen(null, "a", answered(status))).toBeNull();
  });

  it("keeps an id whose first attempt was lost, even if a retry is rejected", () => {
    const kept: PackRequest = { id: "a", lost: true };
    expect(afterFailedOpen(kept, "a", answered(401))).toEqual(kept);
  });
});

describe("a choice about a look that failed to save", () => {
  const keep: LookChoice = { action: "keep", mask_ids: ["7", "3"] };
  const looked: PackRequest = { id: "a", lost: false };
  const gone = new ApiError("x", 409, { code: LOOK_GONE }, null);

  it("is sent again by a retry after a lost connection", () => {
    expect(afterFailedOpen(looked, "a", lostConnection, keep)).toEqual({
      id: "a",
      lost: true,
      choice: keep,
    });
  });

  it("is sent again after being turned down for coming too soon", () => {
    expect(afterFailedOpen(looked, "a", answered(429), keep)).toEqual({
      id: "a",
      lost: false,
      choice: keep,
    });
  });

  it("is forgotten by closing the dialog, but not the request itself", () => {
    expect(forgetChoice({ id: "a", lost: true, choice: keep })).toStrictEqual({
      id: "a",
      lost: true,
    });
    expect(forgetChoice(null)).toBeNull();
  });

  // The server looks for a pack this request opened first, so there isn't one.
  it("leaves nothing to retry once that pack is gone", () => {
    expect(isLookGone(gone)).toBe(true);
    expect(isLookGone(answered(409))).toBe(false);
    expect(isLookGone(lostConnection)).toBe(false);
    expect(afterFailedOpen({ id: "a", lost: true, choice: keep }, "a", gone, keep)).toBeNull();
  });
});
