# Audit Fixes (batch 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the six agreed audit findings: guests losing their collection, player IDs working as logins, sign-up ending on raw JSON, masks promising powers that don't exist, an unreachable Close button, and shared card styles overriding Tailwind classes.

**Architecture:** Guest identity stays a cookie holding `User.id`, but the cookie becomes long-lived, never leaves the server, and stops working once that player has registered. Decision logic goes in small pure modules with injected data access so it can be tested without a database. UI fixes are limited to layout and copy.

**Tech Stack:** Next.js 14 App Router, TypeScript 5.4, Tailwind 3.4, Clerk 6, Prisma 6 (Postgres), Vitest 1.6.

**Spec:** The "Audit findings" section below (the audit was delivered in chat), with `docs/UI.md` as the design authority.

## Audit findings

1. Guests lose their collection when the browser session ends: the guest cookie has no expiry.
2. The ID shown in Settings works as a login when put in the guest cookie, including for players who have since registered.
3. Signing up without a guest cookie ends on a raw JSON 400 at `/api/upgrade-guest`.
5. Akaku and Vahi advertise powers (pack inspection, friend bonus) that don't exist.
6. At 375×553 the pack dialog's Close button sits 37px above the screen and the dialog doesn't scroll.
7. `.card`, `.opaque-card` and `.button-*` sit outside `@layer components`, so they beat Tailwind utilities.

(Item 4, Clerk production keys, is the owner's to do.)

## Global Constraints

- No new runtime or dev dependencies. No Prisma schema change. Never delete player rows.
- `docs/UI.md`: "The UI should feel like a premium digital collectible album, not a game HUD." No dark themes, heavy borders or saturated chrome added.
- `.github/copilot-instructions.md`: small, typed, composable code; pure helpers; validate at edges; no silent catches; never trust client input.
- Tests live in `tests/*.test.ts`, node environment. Vitest has no `@/` alias, so tests and every module they reach must use relative imports.
- Lint: `npx eslint --no-eslintrc -c .eslintrc.json --ext .ts,.tsx <changed files>` must be clean for changed files (plain `yarn lint` fails in this worktree because of a parent config; two `import/order` errors in `tests/engine.test.ts` predate this work).
- Every task ends with `npx vitest run` and `npx tsc --noEmit` clean.
- Never read or copy any `.env` file. Never connect to a real database.
- Stage only the files the task names. Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

- A returning guest who already holds the old session-only cookie: a page visit must upgrade it to a lasting one (Task 1).
- A stale guest cookie on a device whose player has since registered: treated as no identity, sent to `/splash`, never an error page (Task 2).
- A guest who signs in to an account that already has masks: neither collection is lost and they are told what happened (Task 3).
- A signed-in user presenting someone else's guest ID: must never re-link a claimed player (Task 3).
- Dragging the pack dialog's scrollbar: must not count as a backdrop click and close it (Task 5).

---

### Task 1: Guest cookie lasts a year

**Files:**
- Create: `lib/guestCookie.ts`
- Modify: `lib/auth.ts`, `middleware.ts`
- Test: `tests/guestCookie.test.ts`

**Interfaces:**
- Produces, from `lib/guestCookie.ts` (must stay edge-safe: no Prisma, Clerk or Node imports):
  - `GUEST_COOKIE = "kanohi_guest_id"`
  - `GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365`
  - `guestCookieOptions(isProduction?: boolean): { path: "/"; httpOnly: true; sameSite: "lax"; secure: boolean; maxAge: number }`, defaulting to `process.env.NODE_ENV === "production"`
  - `shouldRefreshGuestCookie(req: { pathname: string; hasGuestCookie: boolean; hasClerkSession: boolean }): boolean`
- `lib/auth.ts` keeps re-exporting `GUEST_COOKIE`.

- [ ] **Step 1: Write the failing tests** in `tests/guestCookie.test.ts`

```ts
it("lasts a year and is secure in production", () => {
  expect(guestCookieOptions(true)).toEqual({
    path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: 31536000,
  });
});
it("is not secure outside production", () => {
  expect(guestCookieOptions(false).secure).toBe(false);
});
it("refreshes on page visits by guests", () => {
  expect(shouldRefreshGuestCookie({ pathname: "/collection", hasGuestCookie: true, hasClerkSession: false })).toBe(true);
});
// Each of these is its own `it`, expecting false:
//   no guest cookie on "/"
//   a Clerk session on "/" (signed-in visitors don't need it)
//   "/api/upgrade-guest" and "/api/me" (the route owns the cookie there; a refresh would undo its clear)
```

- [ ] **Step 2: Run** `npx vitest run tests/guestCookie.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `lib/guestCookie.ts`.** `/api` means `pathname === "/api"` or starting with `/api/`.
- [ ] **Step 4: Use it.** `setGuestCookie` in `lib/auth.ts` passes `guestCookieOptions()`. In `middleware.ts`, every path that returns `NextResponse.next()` (including the early allow-list for splash, tutorial and auth routes) re-sets the guest cookie, same value, with `guestCookieOptions()` when `shouldRefreshGuestCookie` says so. Read the value with `req.cookies.get(GUEST_COOKIE)?.value`; an empty value counts as no cookie. Replace the hard-coded cookie name. Redirect behaviour is otherwise unchanged.
- [ ] **Step 5: Run** `npx vitest run`, `npx tsc --noEmit` and lint. Expected: clean.
- [ ] **Step 6: Commit** `fix: keep guest collections for a year`

---

### Task 2: Player IDs stop working as logins

**Files:**
- Create: `lib/guestIdentity.ts`
- Modify: `lib/auth.ts`, `lib/engine.ts` (`mePayload`), `lib/types.ts` (`MePayload`), `lib/tutorial/service.ts`, `app/tutorial/page.tsx` (type only), `app/settings/page.tsx`, `app/collection/page.tsx`, `app/page.tsx`
- Test: `tests/guestIdentity.test.ts`, `tests/engine.test.ts`

**Interfaces:**
- Consumes: `GUEST_COOKIE` from `lib/guestCookie.ts`.
- Produces:
  - `lib/guestIdentity.ts`: `resolveGuestId(cookieValue: string | undefined, findUser: (id: string) => Promise<{ clerkId: string | null } | null>): Promise<string | null>`
  - `lib/types.ts`: `PublicUser = Pick<User, "created_at">`, `PublicUserMask = Omit<UserMask, "user_id">`; `MePayload.user: PublicUser`, `MePayload.equipped: PublicUserMask[]`

- [ ] **Step 1: Write the failing tests**

`tests/guestIdentity.test.ts`, one `it` each, `findUser` as `vi.fn`:

```ts
// undefined or "" cookie            -> null, and findUser is not called
// row { clerkId: null }             -> the cookie value
// no row (new guest, not yet saved) -> the cookie value
// row { clerkId: "user_abc" }       -> null
```

`tests/engine.test.ts`:

```ts
it("never exposes the player id in mePayload", async () => {
  const me = await mePayload(true, USER_ID, store);
  expect(me.equipped.length).toBeGreaterThan(0);
  expect(JSON.stringify(me)).not.toContain(USER_ID);
  expect(Object.keys(me.user)).toEqual(["created_at"]);
});

it("looks registered players up by their Clerk id only", async () => {
  // Wrap `store` so getOrCreateUser records its id argument and always returns
  // the seeded user, whose internal id differs from "clerk-1".
  await mePayload(false, "clerk-1", wrapped);
  expect(new Set(requestedIds)).toEqual(new Set(["clerk-1"]));
});
```

- [ ] **Step 2: Run** `npx vitest run`. Expected: the new tests FAIL. The second engine test fails because `mePayload` passes the internal `user.id` to `packStatus`, which for registered players creates a stray account and reports its pack timer.
- [ ] **Step 3: Implement `resolveGuestId`** and use it in both `getUserId` and `getOrCreateUserId` in `lib/auth.ts`, with a Prisma `user.findUnique({ where: { id }, select: { clerkId: true } })` lookup. A rejected cookie behaves exactly like a missing one: `getUserId` returns `{ userId: null, isGuest: false }`; `getOrCreateUserId` issues a new guest ID with `setCookie: true`. Lookup errors propagate.
- [ ] **Step 4: Trim the payloads.** `mePayload` returns `user: { created_at }`, strips `user_id` from `equipped`, and passes `userId` (not `user.id`) to `packStatus`. Remove `user_id` from every object `lib/tutorial/service.ts` returns to a client (not from database writes or events) and from `ProgressResponse` in `app/tutorial/page.tsx`.
- [ ] **Step 5: Update the pages.** Settings: remove the "ID:" row and show `Account: Guest` or `Account: Registered` in its place, same markup. With no `userId`, Settings, Collection and Home all `redirect("/splash")` (the page that offers sign-in, and where `middleware.ts` already sends visitors with no identity) instead of throwing or going to `/tutorial`.
- [ ] **Step 6: Run** `npx vitest run`, `npx tsc --noEmit` and lint. Expected: clean.
- [ ] **Step 7: Commit** `fix: stop player ids working as logins`

---

### Task 3: Sign-up always ends on a page

**Files:**
- Create: `lib/guestUpgrade.ts` (pure decision), `lib/store/guestUpgradeStore.ts` (Prisma)
- Modify: `app/api/upgrade-guest/route.ts`, `app/settings/page.tsx`, `app/sign-up/[[...sign-up]]/page.tsx`, `app/sign-in/[[...sign-in]]/page.tsx`, `.env.example`
- Test: `tests/guestUpgrade.test.ts`

**Interfaces:**
- Produces, from `lib/guestUpgrade.ts`:

```ts
export type GuestUpgradeOutcome =
  | "linked" | "already_linked" | "no_guest" | "claimed_by_other" | "account_has_collection";
export interface GuestUpgradeStore {
  findGuest(id: string): Promise<{ clerkId: string | null } | null>;
  findAccount(clerkId: string): Promise<{ id: string; hasCollection: boolean } | null>;
  /** Atomically frees clerkId from releaseUserId (if any) and sets it on an unclaimed guest. False if the guest was claimed meanwhile. */
  link(args: { guestId: string; clerkId: string; releaseUserId: string | null }): Promise<boolean>;
}
export function upgradeGuest(store: GuestUpgradeStore, args: { guestId: string | undefined; clerkId: string }): Promise<GuestUpgradeOutcome>;
```

- [ ] **Step 1: Write the failing tests** in `tests/guestUpgrade.test.ts` against an in-memory `GuestUpgradeStore`, asserting the outcome and the resulting owner of each row:

| Situation | Outcome | Rows after |
|---|---|---|
| No guest ID | `no_guest` | unchanged |
| Guest ID with no row | `no_guest` | unchanged |
| Guest row, new Clerk user | `linked` | guest row has the Clerk ID |
| Guest row already has this Clerk ID (retry) | `already_linked` | unchanged |
| Guest row has another Clerk ID | `claimed_by_other` | unchanged |
| Account exists, no masks | `linked` | guest row has the Clerk ID; the empty row's is `null` and the row still exists |
| Account exists with masks | `account_has_collection` | unchanged |
| `link` returns false | `claimed_by_other` | unchanged |

- [ ] **Step 2: Run** `npx vitest run tests/guestUpgrade.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `upgradeGuest`**, then `lib/store/guestUpgradeStore.ts` exporting `guestUpgradeStore: GuestUpgradeStore`. `hasCollection` means at least one `UserMask`. `link` runs in one `prisma.$transaction`; it claims with `updateMany({ where: { id: guestId, clerkId: null } })` and must roll the release back when that count is 0.
- [ ] **Step 4: Rewrite the route's responses.** Always a redirect, never JSON, with `x-request-id` and span logging kept:

| Case | Redirect | Guest cookie |
|---|---|---|
| Not signed in | `/sign-in?redirect_url=/api/upgrade-guest` | kept |
| `linked`, `already_linked`, `no_guest`, `claimed_by_other` | `/` | cleared |
| `account_has_collection` | `/settings?upgrade=account-has-collection` | kept |
| Unexpected error (log with `span.error`) | `/settings?upgrade=failed` | kept |

- [ ] **Step 5: Show the notice in Settings**, above "Account:", only for signed-in players and only for these two values of `searchParams.upgrade`. Use the soft yellow notice style already on that page.
  - `account-has-collection`: "This account already has a collection, so your guest collection wasn't added. Sign out to go back to it."
  - `failed`: "We couldn't add your guest collection to this account." followed by an `<a href="/api/upgrade-guest">` reading "Try again". Not `next/link`, which could prefetch it.
- [ ] **Step 6: Route every sign-up through the upgrade.** Sign-up page: `<SignUp fallbackRedirectUrl="/api/upgrade-guest" signInFallbackRedirectUrl="/api/upgrade-guest" />`, dropping the hand-passed deprecated `redirectUrl` (Clerk reads `?redirect_url=` itself and prefers it over the fallback). Sign-in page: replace `redirectUrl` with `signUpFallbackRedirectUrl="/api/upgrade-guest"`. Set `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/api/upgrade-guest` in `.env.example`.
- [ ] **Step 7: Run** `npx vitest run`, `npx tsc --noEmit` and lint. Expected: clean.
- [ ] **Step 8: Commit** `fix: end sign-up on a page and protect claimed players`

---

### Task 4: Masks only promise powers they have

Akaku stays a starter choice, since the six Great Masks belong together; the copy tells the truth before the player picks.

**Files:**
- Modify: `lib/clientConstants.ts`, `lib/staticData.ts`
- Test: `tests/maskPowers.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
it.each(["INSPECTION", "FRIEND_BONUS"] as const)("%s says it has no power yet", (buff) => {
  expect(formatBuffValue(buff, 0.5)).toBe("No power yet");
  expect(formatBuffValue(buff, 0)).toBe("No power yet");
});
it("explains what is missing", () => {
  expect(getBuffDescription("INSPECTION")).toBe("Pack inspection isn't available yet, so equipping this mask does nothing for now.");
  expect(getBuffDescription("FRIEND_BONUS")).toBe("Friend bonuses aren't available yet, so equipping this mask does nothing for now.");
});
it("does not promise the powers in mask descriptions", () => {
  // masks "5" and "13" from lib/staticData.ts
  expect(akaku.description).toBe("Great Mask of X-Ray Vision. Its power isn't available yet.");
  expect(vahi.description).toBe("The Legendary Mask of Time. Its power isn't available yet.");
});
it("still formats working powers", () => {
  expect(formatBuffValue("PROTODERMIS", 0.1)).toBe("+10.0% protodermis");
});
```

- [ ] **Step 2: Run** `npx vitest run tests/maskPowers.test.ts`. Expected: the first three FAIL.
- [ ] **Step 3: Implement.** The unimplemented check comes before the `value === 0` shortcut.
- [ ] **Step 4: Run** `npx vitest run`, `npx tsc --noEmit` and lint. Expected: clean.
- [ ] **Step 5: Commit** `fix: stop masks promising powers they lack`

---

### Task 5: Pack dialog scrolls on short screens

**Files:**
- Modify: `app/components/PackOpeningModal.tsx` (outer markup only)

There is no DOM test setup and adding one is out of scope, so the controller checks this in a browser at 375×553, 667×375 and 1280×800.

- [ ] **Step 1: Split the overlay into a scroller and a centering layer.**
  - Outer (keeps `role="dialog"`, `aria-modal`, `aria-label`): `fixed inset-0 z-[200] h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-black backdrop-blur-sm`
  - New inner layer: `flex min-h-full items-center justify-center px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Move the backdrop `onMouseDown` here, so pressing the outer element's scrollbar can't close the dialog. `min-h-full` keeps short content centred and lets tall content start at the top.
  - The existing `w-full max-w-3xl relative` content box and everything in it are unchanged.
- [ ] **Step 2: Run** `npx vitest run`, `npx tsc --noEmit` and lint. Expected: clean.
- [ ] **Step 3: Commit** `fix: let the pack dialog scroll on short screens`

---

### Task 6: Utilities beat shared card and button styles

**Files:**
- Modify: `app/globals.css`, `app/splash/page.tsx`
- Test: `tests/sharedStyles.test.ts`

- [ ] **Step 1: Write the failing test.** Compile `app/globals.css` with the installed `postcss` and `tailwindcss`, using the repo's Tailwind theme and `content: [{ raw: '<div class="card opaque-card button-primary button-secondary bg-yellow-50 p-2 py-3">' }]`. For each of `.card`, `.opaque-card`, `.button-primary`, `.button-secondary`, assert that its rule exists and appears before both `.bg-yellow-50` and `.p-2` in the output (walk the PostCSS root; don't search the string).
- [ ] **Step 2: Run** `npx vitest run tests/sharedStyles.test.ts`. Expected: FAIL on order.
- [ ] **Step 3: Implement.** Wrap exactly those four rules in one `@layer components { … }`. Leave every other rule where it is.
- [ ] **Step 4: Fix the splash buttons.** Add `py-3` to the "Enter tutorial" link so it matches the "Sign in" pill beside it.
- [ ] **Step 5: Run** `npx vitest run`, `npx tsc --noEmit` and lint. Expected: clean.
- [ ] **Step 6: Commit** `fix: let utilities override shared card styles`
