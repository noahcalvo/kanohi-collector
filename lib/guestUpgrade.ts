// Decides what happens to a guest's player row when its owner signs in. No
// player row is ever deleted, and a claimed guest row is never re-assigned.
export type GuestUpgradeOutcome =
  | "linked"
  | "already_linked"
  | "no_guest"
  | "claimed_by_other"
  | "account_has_collection";

export interface GuestUpgradeStore {
  findGuest(
    id: string,
  ): Promise<{ clerkId: string | null; hasCollection: boolean } | null>;
  findAccount(
    clerkId: string,
  ): Promise<{ id: string; hasCollection: boolean } | null>;
  /** Atomically frees clerkId from releaseUserId (if any) and sets it on an unclaimed guest. False if the guest was claimed meanwhile. */
  link(args: {
    guestId: string;
    clerkId: string;
    releaseUserId: string | null;
  }): Promise<boolean>;
}

export async function upgradeGuest(
  store: GuestUpgradeStore,
  args: { guestId: string | undefined; clerkId: string },
): Promise<GuestUpgradeOutcome> {
  const { guestId, clerkId } = args;
  if (!guestId) return "no_guest";

  const guest = await store.findGuest(guestId);
  if (!guest) return "no_guest";
  if (guest.clerkId === clerkId) return "already_linked";
  if (guest.clerkId) return "claimed_by_other";

  // Opening Home while signed in creates an empty account row, which may be
  // replaced. One with masks may not.
  const account = await store.findAccount(clerkId);
  // A simultaneous request may have linked the guest since it was read.
  if (account?.id === guestId) return "already_linked";
  if (account?.hasCollection) {
    // An empty guest has nothing to lose, so there is nothing to report.
    return guest.hasCollection ? "account_has_collection" : "no_guest";
  }

  const linked = await store.link({
    guestId,
    clerkId,
    releaseUserId: account?.id ?? null,
  });
  return linked ? "linked" : "claimed_by_other";
}
