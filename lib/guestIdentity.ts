// A guest cookie is only good for a guest. Once a player has registered, they
// are identified by Clerk alone, so their player id must stop working.
export async function resolveGuestId(
  cookieValue: string | undefined,
  findUser: (id: string) => Promise<{ clerkId: string | null } | null>,
): Promise<string | null> {
  if (!cookieValue) return null;
  const user = await findUser(cookieValue);
  // No row means a new guest who has not been saved yet.
  return user?.clerkId ? null : cookieValue;
}
