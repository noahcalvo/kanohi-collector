import { describe, expect, it, vi } from "vitest";
import { resolveGuestId } from "../lib/guestIdentity";

const GUEST_ID = "guest-1";

describe("resolveGuestId", () => {
  it("ignores a missing or empty cookie without looking anything up", async () => {
    const findUser = vi.fn(async () => null);
    expect(await resolveGuestId(undefined, findUser)).toBeNull();
    expect(await resolveGuestId("", findUser)).toBeNull();
    expect(findUser).not.toHaveBeenCalled();
  });

  it("accepts the id of a guest player", async () => {
    const findUser = vi.fn(async () => ({ clerkId: null }));
    expect(await resolveGuestId(GUEST_ID, findUser)).toBe(GUEST_ID);
    expect(findUser).toHaveBeenCalledWith(GUEST_ID);
  });

  it("accepts a new guest id that has no player row yet", async () => {
    const findUser = vi.fn(async () => null);
    expect(await resolveGuestId(GUEST_ID, findUser)).toBe(GUEST_ID);
  });

  it("rejects the id of a registered player", async () => {
    const findUser = vi.fn(async () => ({ clerkId: "user_abc" }));
    expect(await resolveGuestId(GUEST_ID, findUser)).toBeNull();
  });
});
