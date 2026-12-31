# Friends

Two players who enter one another's code see how the other's island is going, and can send each other packs, which the crab brings. In the story a friend is another you, on another Mata Nui. The game never explains that. There's nothing to gain from having friends, and nothing is lost without them.

| What | Rule |
|---|---|
| Adding | With a code or a link. Friends at once, on both sides. Needs a mask and a name. 100 at most. |
| Sending | After Naming day, with an account. One friend every 72 hours, and nobody gets more than 5 in 7 days, from everyone together. |
| Receiving | Always, guests included |
| The first friend | One plain crab pack for each of you, once ever |

## Code

- `lib/friends/`: `code.ts` and `name.ts` read what's typed, `rules.ts` has the limits, `card.ts` decides what one player may see of another. `service.ts` saves everything, `list.ts` loads the page, `words.ts` has every line.
- Routes: `app/api/friends/`, all through `friendsRoute` (`lib/api/friendsRoute.ts`).
- Page: `app/friends/`, `app/hooks/useFriends.ts`. The crab's card on Home: `app/components/FriendPackCard.tsx`.
- A link: `middleware.ts` keeps its code in a cookie (`lib/friends/codeCookie.ts`), and `<AddFriend>` asks, on the Friends page or on Home after the tutorial.
- Tests: `friendRules`, `friendCard`, `friendCode`, `friendWords`, `friendsPage`, `friendLink`, and with Postgres `friends.db`, `friendPacks.db`, `friendList.db`.

## Watch out

- **No player id ever reaches a browser.** A guest's id is also their login. The browser gets the id of a friendship or of a pack.
- **What the viewer hasn't found is left out on the server:** a mask, a hidden color, a character, Vahi, favorites. Nothing says that something is missing.
- A friend's row and sheet show their saved eye color (`User.eyeColor`) unless the mask is hidden. The list also refreshes when you return to the tab.
- Nothing says when a friend was last here, that they removed you, or that it's your turn. No badge.
- The level is shown only on the Friends page, a friend's sheet and in Settings, and nothing in the game depends on it.
- A link never adds anybody by itself.
- These routes never answer 400, as the page takes that for a change that may have been saved. The messages of `NO_FRIEND`, `CANT_SEND` and `BAD_REQUEST` are for developers, and `friendErrorMessage` never shows them.
- Neither friends' packs nor the first friend's pack count toward Naming day. The first friend's is one of the crab's own all the same, with its usual lines, and a friend's isn't.
- Every change goes through `change` from `useFriends`, or `useChange` on another page. It refreshes after an error too.

## Details

- Rules: [Friends page](../spec.md#7-friends-page), [Friend System](../spec.md#friend-system), [API](../spec.md#friends)
- Why, and the approved words: [design](../superpowers/specs/2026-12-30-friends-design.md)
