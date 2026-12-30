import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddFriend } from "../app/components/AddFriend";
import { FriendsClient } from "../app/friends/components/FriendsClient";
import { isAnswered, putAway } from "../app/lib/friendLink";
import { FRIEND_CODE_COOKIE, friendCodeToKeep } from "../lib/friends/codeCookie";
import type { FriendInvite, FriendsPayload } from "../lib/types";

const noah: FriendInvite = { code: "KR7M4XTD", name: "Noah", needs_name: false };
const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const buttons = (html: string) =>
  Array.from(html.matchAll(/<button.*?<\/button>/g), ([button]) => text(button));

describe("the code a link leaves behind", () => {
  const kept = (path: string) => friendCodeToKeep(new URL(path, "https://kanohi.test"));

  it("is the one in a link to the Friends page", () => {
    expect(kept("/friends?code=KR7M-4XTD")).toBe("KR7M4XTD");
    expect(kept("/friends?code=kr7m-4xtd")).toBe("KR7M4XTD");
  });

  it("isn't there for another page, without a code or with a bad one", () => {
    expect(kept("/?code=KR7M-4XTD")).toBeNull();
    expect(kept("/api/friends?code=KR7M-4XTD")).toBeNull();
    expect(kept("/friends")).toBeNull();
    expect(kept("/friends?code=")).toBeNull();
    expect(kept("/friends?code=hello")).toBeNull();
  });
});

describe("the question a link asks", () => {
  const question = (invite: Partial<FriendInvite> = {}) =>
    renderToStaticMarkup(
      createElement(AddFriend, {
        invite: { ...noah, ...invite },
        change: async () => ({ saved: true, error: null }),
        onDone: () => {},
      }),
    );

  it("asks before it adds anyone", () => {
    const html = question();
    expect(text(html)).toContain("Add Noah?");
    expect(buttons(html)).toEqual(["Add", "Not now"]);
    expect(html).not.toContain("<input");
  });

  it("has a field for your name if you have none, with the same two answers", () => {
    const html = question({ needs_name: true });
    expect(text(html)).toContain("Add Noah?");
    expect(text(html)).toContain("What should friends call you?");
    expect(buttons(html)).toEqual(["Add", "Not now"]);
  });
});

describe("the Friends page, opened from a link", () => {
  const page = (invite?: FriendInvite | null, payload: Partial<FriendsPayload> = {}) =>
    renderToStaticMarkup(
      createElement(FriendsClient, {
        initialFriends: { name: "Lena", code: "9999-9999", can_add: true, friends: [], ...payload },
        invite,
      }),
    );

  it("asks about whoever the code belongs to", () => {
    expect(text(page(noah))).toContain("Add Noah?");
    expect(text(page(noah))).not.toContain("This code doesn't work.");
  });

  it("says so if the code doesn't work", () => {
    expect(text(page(null))).toContain("This code doesn't work.");
  });

  it("says neither without a link", () => {
    expect(text(page())).not.toContain("This code doesn't work.");
    expect(text(page())).not.toContain("Add Noah?");
  });

  it("has one field for your name, not two", () => {
    const html = page({ ...noah, needs_name: true }, { name: null, code: null });
    expect(html.match(/What should friends call you\?/g)).toHaveLength(1);
  });

  it("says what's missing without a mask, and asks nothing yet", () => {
    const html = text(page(noah, { name: null, code: null, can_add: false }));
    expect(html).toContain("Find your first mask before you add a friend.");
    expect(html).not.toContain("Add Noah?");
  });
});

describe("an answered question", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("isn't asked again, even by a page that still has it", () => {
    vi.stubGlobal("document", { cookie: "" });
    expect(isAnswered("KR7M4XTD")).toBe(false);
    putAway("KR7M4XTD");
    expect(isAnswered("KR7M4XTD")).toBe(true);
    expect(isAnswered("9999CCCC")).toBe(false);
    expect(document.cookie).toMatch(new RegExp(`^${FRIEND_CODE_COOKIE}=;.*path=/;.*max-age=0`));
  });
});
