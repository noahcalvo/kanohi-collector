import { afterEach, describe, expect, it, vi } from "vitest";
import { formatApiErrorMessage } from "../app/lib/errors";
import { ApiError, fetchJson } from "../app/lib/fetchJson";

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
