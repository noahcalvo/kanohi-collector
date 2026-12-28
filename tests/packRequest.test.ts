import { describe, expect, it } from "vitest";
import { ApiError } from "../app/lib/fetchJson";
import { afterFailedOpen, type PackRequest } from "../app/lib/packRequest";
import { PACK_NOT_READY } from "../lib/clientConstants";

const lostConnection = new TypeError("Failed to fetch");
const answered = (status: number) => new ApiError("x", status, null, null);
const notReady = new ApiError("Pack not ready", 400, { code: PACK_NOT_READY }, null);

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
  it("stops calling the pack lost once the server says none is ready", () => {
    expect(afterFailedOpen({ id: "a", lost: true }, "a", notReady)).toEqual({
      id: "a",
      lost: false,
    });
  });

  it.each([401, 409, 429])("drops a new id that was rejected with %i", (status) => {
    expect(afterFailedOpen(null, "a", answered(status))).toBeNull();
  });

  it("keeps an id whose first attempt was lost, even if a retry is rejected", () => {
    const kept: PackRequest = { id: "a", lost: true };
    expect(afterFailedOpen(kept, "a", answered(401))).toEqual(kept);
  });
});
