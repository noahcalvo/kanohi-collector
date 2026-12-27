import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { prisma } from "./db/prisma";
import { GUEST_COOKIE, guestCookieOptions } from "./guestCookie";
import { resolveGuestId } from "./guestIdentity";
import { createNewGuestId } from "./guestUser";
import { log } from "./logger";

export { GUEST_COOKIE };

export async function getUserIdOrThrow(): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

// The guest id from the cookie, or null if there is none or it may not be used.
async function readGuestId(): Promise<string | null> {
  const cookieValue = cookies().get(GUEST_COOKIE)?.value;
  log.debug("[auth] guestId from cookie", Boolean(cookieValue));
  return resolveGuestId(cookieValue, (id) =>
    prisma.user.findUnique({ where: { id }, select: { clerkId: true } }),
  );
}

// Returns userId if authenticated, otherwise returns a guest id (from cookie or generates one)
export async function getOrCreateUserId(): Promise<{
  isGuest: boolean;
  userId: string;
  setCookie: boolean;
}> {
  let setCookie = false;
  const { userId } = await auth();
  if (userId) return { userId, isGuest: false, setCookie };
  let guestId = await readGuestId();
  if (!guestId) {
    setCookie = true;
    guestId = createNewGuestId();
  }
  return { userId: guestId, isGuest: true, setCookie };
}

export async function getUserId(): Promise<{
  userId: string | null;
  isGuest: boolean;
}> {
  const { userId } = await auth();
  if (userId) return { userId, isGuest: false };
  const guestId = await readGuestId();
  if (guestId) {
    return { userId: guestId, isGuest: true };
  }
  return { userId: null, isGuest: false };
}

// Helper to set guest cookie in a Server Action or Route Handler
export function setGuestCookie(guestId: string) {
  cookies().set(GUEST_COOKIE, guestId, guestCookieOptions());
}
