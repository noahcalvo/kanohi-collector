import { afterEach, describe, expect, it, vi } from "vitest";
import { formatApiErrorMessage, friendErrorMessage } from "../app/lib/errors";
import { ApiError, fetchJson } from "../app/lib/fetchJson";
import { CANT_EXPLORE, LOOK_WAITING } from "../lib/clientConstants";
import { CANT_EXPLORE_LINE, LOOK_WAITING_LINE } from "../lib/exploration/words";

const COULD_NOT_CONNECT = "Couldn't connect. Check your connection and try again.";

describe("formatApiErrorMessage", () => {
  it.each([
    ["Chrome", "Failed to fetch"],
    ["Firefox", "NetworkError when attempting to fetch resource."],
    ["Safari", "Load failed"],
    ["Safari offline", "The Internet connection appears to be offline."],
  ])("explains a network error in %s", (_, message) => {
    expect(formatApiErrorMessage(new TypeError(message))).toBe(COULD_NOT_CONNECT);
  });

  it("passes on what the server said, with its reference", () => {
    expect(formatApiErrorMessage(new ApiError("Pack not ready", 400, null, "r1"))).toBe(
      "Pack not ready (ref r1)",
    );
  });

  it("leaves the reference out of what a player can put right about a friend", () => {
    const answer = (code: string, message: string) => new ApiError(message, 409, { code }, "r1");
    expect(formatApiErrorMessage(answer("BAD_CODE", "This code doesn't work."))).toBe(
      "This code doesn't work.",
    );
    expect(formatApiErrorMessage(answer("NO_GIFT", "No gift"))).toBe("No gift (ref r1)");
  });

  it.each([
    [LOOK_WAITING, LOOK_WAITING_LINE],
    [CANT_EXPLORE, CANT_EXPLORE_LINE],
  ])("leaves it out of why they can't travel, too: %s", (code, line) => {
    expect(formatApiErrorMessage(new ApiError(line, 409, { code }, "r1"))).toBe(line);
  });

  it("never shows a player the words that are for developers", () => {
    const answer = (code: string) => new ApiError("No such friend", 404, { code }, "r1");
    ["NO_FRIEND", "CANT_SEND", "BAD_REQUEST"].forEach((code) =>
      expect(friendErrorMessage(answer(code))).toBeNull(),
    );
    expect(friendErrorMessage(answer("BAD_CODE"))).toBe("No such friend");
    expect(friendErrorMessage(new TypeError("Load failed"))).toBe(COULD_NOT_CONNECT);
  });

  it("falls back for something that isn't an error", () => {
    expect(formatApiErrorMessage("x", "Failed to load")).toBe("Failed to load");
  });
});

describe("fetchJson", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // A dropped connection can cut an answer short after its headers arrived.
  const cutShort = (status: number) => ({
    ok: status < 400,
    status,
    headers: new Headers({ "content-type": "application/json" }),
    json: () => Promise.reject(new TypeError("network error")),
  });

  it("fails when a good answer is cut short, instead of returning nothing", async () => {
    vi.stubGlobal("fetch", async () => cutShort(200));
    await expect(fetchJson("/x")).rejects.toBeInstanceOf(TypeError);
  });

  it("still reports the status of an error answer that is cut short", async () => {
    vi.stubGlobal("fetch", async () => cutShort(500));
    await expect(fetchJson("/x")).rejects.toMatchObject({ status: 500 });
  });
});
