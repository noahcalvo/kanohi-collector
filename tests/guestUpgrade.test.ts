import { describe, expect, it } from "vitest";
import { upgradeGuest, type GuestUpgradeStore } from "../lib/guestUpgrade";

const GUEST_ID = "guest-1";
const ACCOUNT_ID = "account-1";
const CLERK_ID = "user_abc";
const OTHER_CLERK_ID = "user_other";

type Row = { clerkId: string | null; hasCollection: boolean };

function memoryStore(rows: Record<string, Row>): GuestUpgradeStore {
  return {
    async findGuest(id) {
      const row = rows[id];
      return row
        ? { clerkId: row.clerkId, hasCollection: row.hasCollection }
        : null;
    },
    async findAccount(clerkId) {
      const id = Object.keys(rows).find((key) => rows[key].clerkId === clerkId);
      return id ? { id, hasCollection: rows[id].hasCollection } : null;
    },
    async link({ guestId, clerkId, releaseUserId }) {
      if (rows[guestId].clerkId !== null) return false;
      if (releaseUserId) rows[releaseUserId].clerkId = null;
      rows[guestId].clerkId = clerkId;
      return true;
    },
  };
}

const guest = (clerkId: string | null = null): Row => ({
  clerkId,
  hasCollection: true,
});

async function run(rows: Record<string, Row>, guestId: string | undefined) {
  const store = memoryStore(rows);
  return upgradeGuest(store, { guestId, clerkId: CLERK_ID });
}

describe("upgradeGuest", () => {
  it("does nothing without a guest id", async () => {
    const rows = { [GUEST_ID]: guest() };
    expect(await run(rows, undefined)).toBe("no_guest");
    expect(rows).toEqual({ [GUEST_ID]: guest() });
  });

  it("does nothing when the guest id has no player row", async () => {
    const rows = { [GUEST_ID]: guest() };
    expect(await run(rows, "missing")).toBe("no_guest");
    expect(rows).toEqual({ [GUEST_ID]: guest() });
  });

  it("links the guest row to a new Clerk user", async () => {
    const rows = { [GUEST_ID]: guest() };
    expect(await run(rows, GUEST_ID)).toBe("linked");
    expect(rows[GUEST_ID].clerkId).toBe(CLERK_ID);
  });

  it("treats a retry as already linked", async () => {
    const rows = { [GUEST_ID]: guest(CLERK_ID) };
    expect(await run(rows, GUEST_ID)).toBe("already_linked");
    expect(rows).toEqual({ [GUEST_ID]: guest(CLERK_ID) });
  });

  it("refuses a guest row that belongs to someone else", async () => {
    const rows = { [GUEST_ID]: guest(OTHER_CLERK_ID) };
    expect(await run(rows, GUEST_ID)).toBe("claimed_by_other");
    expect(rows).toEqual({ [GUEST_ID]: guest(OTHER_CLERK_ID) });
  });

  it("replaces an account that has no masks, keeping its row", async () => {
    const rows = {
      [GUEST_ID]: guest(),
      [ACCOUNT_ID]: { clerkId: CLERK_ID, hasCollection: false },
    };
    expect(await run(rows, GUEST_ID)).toBe("linked");
    expect(rows).toEqual({
      [GUEST_ID]: guest(CLERK_ID),
      [ACCOUNT_ID]: { clerkId: null, hasCollection: false },
    });
  });

  it("keeps an account that already has masks", async () => {
    const account = { clerkId: CLERK_ID, hasCollection: true };
    const rows = { [GUEST_ID]: guest(), [ACCOUNT_ID]: { ...account } };
    expect(await run(rows, GUEST_ID)).toBe("account_has_collection");
    expect(rows).toEqual({ [GUEST_ID]: guest(), [ACCOUNT_ID]: account });
  });

  it("reports a guest claimed while linking", async () => {
    const rows = { [GUEST_ID]: guest() };
    const store: GuestUpgradeStore = {
      ...memoryStore(rows),
      link: async () => false,
    };
    expect(
      await upgradeGuest(store, { guestId: GUEST_ID, clerkId: CLERK_ID }),
    ).toBe("claimed_by_other");
    expect(rows).toEqual({ [GUEST_ID]: guest() });
  });

  it("treats a row claimed by a simultaneous request as already linked", async () => {
    const rows = { [GUEST_ID]: guest() };
    const base = memoryStore(rows);
    const store: GuestUpgradeStore = {
      ...base,
      async findAccount(clerkId) {
        rows[GUEST_ID].clerkId = clerkId;
        return base.findAccount(clerkId);
      },
    };
    expect(
      await upgradeGuest(store, { guestId: GUEST_ID, clerkId: CLERK_ID }),
    ).toBe("already_linked");
    expect(rows).toEqual({ [GUEST_ID]: guest(CLERK_ID) });
  });

  it("ignores an empty guest when the account has masks", async () => {
    const empty = { clerkId: null, hasCollection: false };
    const account = { clerkId: CLERK_ID, hasCollection: true };
    const rows = { [GUEST_ID]: { ...empty }, [ACCOUNT_ID]: { ...account } };
    expect(await run(rows, GUEST_ID)).toBe("no_guest");
    expect(rows).toEqual({ [GUEST_ID]: empty, [ACCOUNT_ID]: account });
  });

  it("links a guest with no masks when there is no account yet", async () => {
    const rows = { [GUEST_ID]: { clerkId: null, hasCollection: false } };
    expect(await run(rows, GUEST_ID)).toBe("linked");
    expect(rows[GUEST_ID].clerkId).toBe(CLERK_ID);
  });
});
