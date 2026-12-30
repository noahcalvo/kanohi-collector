const PREFIX = "friend:";

/** What the gift route calls a pack that a friend sent. */
export function friendPackKey(id: string): string {
  return PREFIX + id;
}

/** The pack that a key is for, or null if it isn't a friend's. */
export function friendPackId(key: string): string | null {
  return key.startsWith(PREFIX) && key.length > PREFIX.length ? key.slice(PREFIX.length) : null;
}
