import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FriendRow } from "../app/friends/components/FriendRow";
import { FriendDetails } from "../app/friends/components/FriendSheet";
import { FriendsClient } from "../app/friends/components/FriendsClient";
import { createSendRequests } from "../app/lib/sendRequests";
import { knownFriends } from "../app/lib/knownFriends";
import type { FriendCard, FriendsPayload, SendState } from "../lib/types";

const SAVED = { saved: true, error: null };
const lena: FriendCard = {
  id: "friendship-1",
  name: "Lena",
  eye_color: "dark pink",
  level: 63,
  days: 41,
  worn: { kind: "mask", mask_id: "1", color: "red" },
  joined: ["tahu", "gali", "maku"],
  masks_found: 12,
  favorites: ["1", "3"],
  send: { kind: "ready" },
};
const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

const page = (payload: Partial<FriendsPayload> = {}) =>
  renderToStaticMarkup(
    createElement(FriendsClient, {
      initialFriends: { name: "Noah", code: "KR7M-4XTD", can_add: true, friends: [], ...payload },
    }),
  );
const row = (friend: Partial<FriendCard> = {}) =>
  renderToStaticMarkup(
    createElement(FriendRow, {
      friend: { ...lena, ...friend },
      onSend: async () => SAVED,
      onRemove: async () => SAVED,
    }),
  );
const details = (friend: Partial<FriendCard> = {}) =>
  renderToStaticMarkup(
    createElement(FriendDetails, {
      friend: { ...lena, ...friend },
      onSend: async () => SAVED,
      onRemove: async () => SAVED,
    }),
  );

describe("the Friends page", () => {
  it("shows the friend's own eyes on their row and sheet only when the face is visible", () => {
    for (const render of [row, details]) {
      expect(render()).toContain("--eye-glow:255 36 139");
      expect(render({ worn: { kind: "old" } })).toContain("--eye-glow:255 36 139");
      expect(render({ worn: { kind: "hidden" } })).not.toContain("--eye-glow");
    }
  });

  it("has a line for an empty list", () => {
    expect(text(page())).toContain(
      "Somewhere there's another beach like yours. Someone woke up on that one too.",
    );
    expect(text(page({ friends: [lena] }))).not.toContain("Somewhere there's another beach");
  });

  it("shows your code and name, and a field for a friend's code", () => {
    const html = text(page());
    expect(html).toContain("KR7M-4XTD");
    expect(html).toContain("Noah");
    expect(html).toContain("Enter a friend's code");
  });

  it("asks for a name first, without the code and the field for a friend's", () => {
    const html = text(page({ name: null, code: null }));
    expect(html).toContain("What should friends call you?");
    expect(html).toContain("Any name you like. Only friends and people with your code see it.");
    expect(html).not.toContain("Your code");
    expect(html).not.toContain("Enter a friend's code");
  });

  it("says what adding needs, instead of the field", () => {
    const html = text(page({ can_add: false }));
    expect(html).toContain("Find your first mask before you add a friend.");
    expect(html).not.toContain("Enter a friend's code");
  });

  it("keeps the friends in the order they came", () => {
    const html = page({ friends: [{ ...lena, id: "2", name: "Sam" }, lena] });
    expect(html.indexOf("Sam")).toBeLessThan(html.indexOf("Lena"));
  });
});

describe("a friend in the list", () => {
  it("has their name and level", () => {
    expect(text(row())).toContain("Lena");
    expect(text(row())).toContain("Level 63");
  });

  it("has a dot for everyone who joined them, as one picture", () => {
    const html = row();
    expect(html).toContain('aria-label="Tahu, Gali and Maku have joined them"');
    // Gali and Maku are both blue.
    expect(html.match(/rounded-full[^>]*background-color/g)).toHaveLength(3);
    expect(row({ joined: [] })).not.toContain("joined them");
  });

  it("wears no picture of a mask you haven't found", () => {
    expect(row({ worn: { kind: "hidden" } })).not.toContain("<img");
    expect(row()).toContain("<img");
    expect(row({ worn: { kind: "old" } })).toContain("<img");
  });
});

describe("a friend's sheet", () => {
  it("says how far they are", () => {
    const html = text(details());
    expect(html).toContain("Level 63");
    expect(html).toContain("On the island for 41 days");
    expect(html).toContain("12 masks found");
    expect(html).toContain("Favorites: Hau, Miru");
    expect(text(details({ favorites: [] }))).not.toContain("Favorites");
  });

  it("hints at nothing before Naming day", () => {
    const html = details({ send: { kind: "hidden" } });
    expect(html).not.toContain("Send a pack");
    expect(html).not.toMatch(/account/i);
  });

  it("has a button only if a pack can be sent", () => {
    expect(text(details())).toContain("Send a pack");
    const until = new Date(Date.now() + 71 * 3_600_000).toISOString();
    const others: SendState[] = [{ kind: "account" }, { kind: "full" }, { kind: "resting", until }];
    others.forEach((send) => expect(text(details({ send }))).not.toContain("Send a pack"));
    expect(details({ send: { kind: "account" } })).toContain('href="/sign-up"');
  });

  it("has the button back once the rest is over, on a page left open", () => {
    const until = new Date(Date.now() - 1000).toISOString();
    expect(text(details({ send: { kind: "resting", until } }))).toContain("Send a pack");
  });
});

describe("the id of a request to send a pack", () => {
  const state = (send: SendState) => [{ ...lena, send }];
  const until = new Date().toISOString();

  it("stays the same until the pack is known to be sent", () => {
    const requests = createSendRequests();
    const first = requests.idFor(lena.id);
    expect(requests.idFor(lena.id)).toBe(first);
    expect(requests.idFor("friendship-2")).not.toBe(first);
    // The answer was lost, and nothing shows that the pack was saved.
    requests.settle(state({ kind: "ready" }));
    expect(requests.idFor(lena.id)).toBe(first);
  });

  it("is a new one for the next pack, even if the answer to the last was lost", () => {
    const requests = createSendRequests();
    const first = requests.idFor(lena.id);
    requests.settle(state({ kind: "resting", until }));
    expect(requests.idFor(lena.id)).not.toBe(first);
    const second = requests.idFor(lena.id);
    requests.sent(lena.id);
    expect(requests.idFor(lena.id)).not.toBe(second);
  });
});

describe("friends from a newer server", () => {
  it("leaves out characters this version doesn't know", () => {
    const payload: FriendsPayload = { name: "Noah", code: null, can_add: true, friends: [lena] };
    expect(knownFriends(payload)).toEqual(payload);
    const newer = { ...lena, joined: ["tahu", "someone-new"] } as unknown as FriendCard;
    expect(knownFriends({ ...payload, friends: [newer] }).friends[0].joined).toEqual(["tahu"]);
  });
});
