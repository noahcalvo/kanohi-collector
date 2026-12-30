import { FRIEND_CODE_COOKIE } from "../../lib/friends/codeCookie";

// The cookie brings the question to a page, and Next.js may show that page again from
// before it was answered. So answers are remembered here too, until the next full load.
const answered = new Set<string>();

export function clearFriendCode() {
  document.cookie = `${FRIEND_CODE_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/** After either answer to "Add Noah?". */
export function putAway(code: string) {
  answered.add(code);
  clearFriendCode();
}

export function isAnswered(code: string): boolean {
  return answered.has(code);
}
