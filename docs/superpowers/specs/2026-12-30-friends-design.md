# Friends

**Status:** approved by Noah on 2026-12-30, with every line in [Words](#words). The game uses those lines word for word. None of it is built: there's only a placeholder page and an unused `Friend` type, and both get replaced. Contains spoilers.

## In short

You add a friend by entering their code. Each of you then sees the other in a list: their head in the mask they wear, their name, who has joined them, how long they've been on the island, and their level. Once you've named the crab, you can send friends packs, and the crab carries them over.

In the story, a friend is another you, who woke on the same beach on another Mata Nui. The game never explains that.

It serves **Belonging** (someone else is out there, and thinks of you) and **Wonder** (how does the crab get across?).

## What Noah has decided

- Friends can send each other gift packs.
- Sending is unlocked by Naming day, once the crab is named. Receiving works at any stage.
- You can send one account a pack every 3 days at most.
- Nobody can be sent a pack if they've already received 5 that week.
- Having a friend earns an achievement.
- A friend shows a colored dot for each character unlocked, a level, a name and an age.
- The level is all mask levels added up, and is written **Level 63**. It may break the rule against player levels in IDENTITY, as long as it's only in the friends list and your own account details.
- You add a friend with **their own code**.

Proposed by Claude in the conversation, and not objected to: friends are other versions of you, sending needs an account, a gift for both sides of a first friendship, favorites on a friend's page, names that only friends see, "age" meaning time on the island, and dropping the old plan's pack luck bonus and online status.

## Goals and limits

**Goals:** seeing how somebody else's island is going, and being able to give them something.

**Not part of this:** chat, trading, searching for players, notifications, and any bonus for having friends.

**It fails if**

- having friends becomes the useful way to play, or having none feels like a loss
- anyone feels they owe a visit or a pack. So nothing says when a friend was last here, who hasn't sent anything, or that it's your turn.
- a friend's page gives away a mask, a color, a person or a moment the player hasn't found
- one player's id reaches another player's browser. **A guest's id is also their login.**

## The story

| Source | What it says |
|---|---|
| [Alternate universes](https://biosector01.com/wiki/Alternate_Universes) | For every decision there's a timeline where it went differently. |
| [The Kingdom](https://biosector01.com/wiki/The_Kingdom_Alternate_Universe) | Takanuva is brought to another universe by a damaged mask, and meets another version of himself on another island of Mata Nui. |
| [Naming Day](https://biosector01.com/wiki/Naming_Day) | Giving presents is part of it, though more on Metru Nui than on Mata Nui. |

Read on BIONICLEsector01 on 30 December 2026. The serial itself wasn't opened. That a crab crosses between islands is **ours**.

So sending presents after Naming day has a root in the lore, and so does another you. Neither source is named in the game, and nothing says who "you" are. The page is called **Friends**, in plain words. The story's own lines go on calling the Toa and Turaga your friends, and don't change.

## Approaches

**How you add someone.** The game can be installed on an iPhone's home screen, and a link opened there may go to Safari, where the player isn't signed in. A link alone isn't enough.

| | For | Against |
|---|---|---|
| **Your own code, also as a link** (Noah's choice) | Simplest. Works everywhere. | If it's passed around, strangers can add you until you change it. |
| One-time invites | Safest if one leaks. | A new one for every friend. |
| A code, then approval | Most control. | Requests that wait for an answer. |

Searching by name was left out: it needs public, unique names, and lets strangers find anyone.

**Where friends' packs are saved** *(Claude's call)*. A table of their own. The crab's packs so far are moments of the story, which are saved once for each player and never again, so a second pack from the same friend has no place there.

## Adding a friend

**Your code** is 8 characters, such as `KR7M-4XTD`, made of digits and consonants that can't be mistaken for each other or spell a word. Capitals and the dash don't matter when it's typed. It's made the first time it's needed, and has nothing to do with your player id. With about 110 billion possible codes, guessing one isn't practical.

- Entering a code makes you friends at once, on both sides.
- **Share** opens the phone's share menu with a link that contains the code. Where there's no such menu, it copies the link.
- **Change code** makes a new one. The old one stops working at once. Friends stay friends.
- You need a name before you can share your code or add somebody.
- You need at least one mask. Guests can add friends and be added.
- 100 friends at most.

**The link** never adds anybody by itself. It opens the Friends page and asks: **Add Noah?** A new player goes through the tutorial first, as anyone does. The code is remembered for 30 days, and Home shows one card with the same question once the tutorial is finished and no scene is playing. **Not now** puts it away for good.

| What's entered | What it says |
|---|---|
| A code nobody has, or an old one | This code doesn't work. |
| Your own | That's your own code. |
| Someone who's already a friend | You and Noah are already friends. |
| You or they have 100 friends | There's no room for another friend. |

**Removing a friend** asks first, and removes both of you from each other's lists. They aren't told. Someone you removed can't add you again: your code says "This code doesn't work." to them, even a new one. You can still add them. Packs they had already sent stay yours.

**Your name** is up to 24 characters, cut the way the crab's is (`limitName`). It can't be blank, needn't be unique, and can be changed at any time. Only friends and people who have your code see it. The field says so, and doesn't ask for a real name.

## The Friends page

A fifth button in the bottom bar, between Chronicle and Settings. No badge, ever.

```
Friends

  Your code   KR7M-4XTD        [Share]
  Your name   Noah  (edit)      Change code

  Enter a friend's code  [________]  [Add]

  (head)  Lena                    Level 63
          ● ● ● ● ●
  (head)  Sam                     Level 8
          ●
```

The newest friend comes first. With no friends yet, the list is replaced by the line in [Words](#words). Tapping a friend opens a sheet:

```
        (their head, larger)
             Lena
           Level 63
   On the island for 41 days
         ● ● ● ● ●
       12 masks found
    Favorites: Hau, Miru

        [Send a pack]
             Remove
```

| Part | Rule |
|---|---|
| Head | The mask they wear, or the old mask everyone wakes up in |
| Level | The levels of all masks they own, added up. Vahi's counts. |
| Age | Whole days since they began. On the first day: "On the island since today". |
| Dots | One for each character who has joined them, in that character's color and in cast order. Two can look the same, as Gali and Maku are both blue. The names are there for screen readers. |
| Masks found | Different masks, not copies |
| Favorites | Only if they've chosen any |

**What you haven't found stays hidden.** The server leaves it out, so the browser never has it:

- A mask you don't own is worn as the gray shape with a question mark, and isn't named. The shape comes from `<UndiscoveredMasks>`, which can't be put on a head as it is.
- One of the three hidden colors is shown in gray until you've found it.
- A character has a dot only if you've met them too. There's no gap, and nothing says that some are missing.
- Vahi isn't counted among their masks until you have it.
- Favorites appear once you've seen the memory of the little shop.

So a new player sees fewer dots than an old friend really has, and more of them as their own story goes on.

**Your own level** is also in Settings, under your account. It's nowhere else: not on Home, in the Collection, in the Chronicle, or in anything the game gives.

## Sending a pack

You can send one if all of these are true. The server checks them again when you press the button.

1. You have an account.
2. You've seen Naming day. Skipping its scene counts, as it does everywhere else.
3. You two are friends.
4. You haven't sent this friend a pack in the last 3 days (72 hours).
5. They've been sent fewer than 5 packs in the last 7 days, by all their friends together.

"That week" is the last 7 days, not a calendar week. So there's no day when everything resets, and nothing to use up before Sunday. The first pack's place opens again 7 days after it was sent. It costs the sender nothing.

| State | On the friend's sheet |
|---|---|
| Naming day not seen | Nothing. It isn't hinted at. |
| Naming day seen, no account | Create an account to send packs. |
| Ready | **Send a pack** |
| Sent in the last 3 days | You can send another in 2 days. (or "tomorrow", or "later today") |
| They have had 5 | Lena can't get any more packs right now. |
| Failed | The error under the button, which is ready again |

Pressing twice, or sending the request again after a lost answer, sends one pack. Two friends can't both take the last of the five places: the count and the new pack are saved under a lock on the receiver.

**Against bots:** any number of extra accounts brings one player 5 packs a week at the very most, as much as real friends would. The free packs are about 28 a week. Each account that sends must also have opened 8 of the crab's packs, which is what Naming day asks for.

## Receiving a pack

- It waits with the crab on Home, after any packs the crab has from the story. It never expires.
- It's an ordinary pack of two masks, drawn when it's opened, with the receiver's powers and favorites, just like the crab's plain pack. It doesn't touch the pack timer or the count toward a Rare.
- The card has one of the crab's lines, and under it who sent the pack, smaller, like the author of a message: **Sent by Lena**. Noah asked for this. It's the name the friend typed for themselves.
- It opens with the usual animation. Opening it twice gives the same masks.
- **It doesn't count toward the 8 packs that bring Naming day,** and it doesn't use up one of the crab's usual lines. The pack for a first friend doesn't count toward Naming day either, so friends can't hurry anyone's story. It is one of the crab's own visits, though: for a new player it's often the first, and the crab should introduce itself only once.
- If the friend is removed, the pack stays. It shows the name they had when they sent it, so nobody you removed learns a new one.

## The first friend

Both players get one of the crab's plain packs the first time they have a friend, whoever entered the code. It's once ever: removing and adding again brings nothing. It's saved like the pack for creating an account, and like that one it has no scene and no entry in the Chronicle. A scene was considered *(Claude's call)*: half the time it would play for someone who did nothing, since their friend entered the code.

## Words

All approved by Noah on 2026-12-30. The crab has no name in them, as someone can receive a pack before Naming day.

| Where | Line |
|---|---|
| The first pack from a friend | The crab has brought a parcel. The handwriting is yours. You don't remember writing it. |
| Later ones, in turn | There's sand on this pack. It isn't from your beach. |
| | The crab comes up out of the sea with a pack. You wait a while to see if anything else does. |
| | The crab has brought a pack from a long way off. It would like to sit down now. |
| Under each of them, smaller, like the author of a message | Sent by Lena |
| The first friend's pack | For finding a friend |
| No friends yet | Somewhere there's another beach like yours. Someone woke up on that one too. |
| By the name field | Any name you like. Only friends and people with your code see it. |
| After sending | The crab has it. |

Buttons and errors are above, in the tables.

## Sound, motion, screen readers

- **Adding a friend** plays `named`, the two notes of writing down a name, once it's saved.
- **Sending is silent.** The crab's line answers it. Changing a name or code and removing a friend are silent too.
- **Opening** has the pack's own sounds.
- No new animation. The crab's card fades in as it does today.
- The dots are one picture with one label, such as "Tahu, Gali and Vakama have joined them".

## How it's saved

Only additions, so the live version keeps working in between. **The SQL has to run on the live database before merging**, as the README says.

| Where | What |
|---|---|
| `User` | `friendName` and `friendCode` (unique), both empty until they're used |
| New table for friendships | One row for each pair, whoever added whom, with when it began, and who ended it if someone did. A pair can't be saved twice. |
| New table for friends' packs | Sender and their name at the time, receiver, when it was sent, when it was opened, and the id of the request, which is unique for each sender |
| `StoryEntry` | A new key for the first friend |

- The browser gets the id of a friendship or a pack, never a player's.
- Limits are counted from the saved packs, so removing and adding a friend again doesn't get around them.
- A guest who creates an account keeps everything, as it's the same player row. A guest who signs in to an account that already has masks keeps two separate players, as today, and the friends stay with the guest.
- Reading a friend changes nothing of theirs. It shows what was last saved, and doesn't bring their story up to date.
- Friends' packs are a separate list in what `/api/me` returns. A page that was open before the update ignores it, rather than calling them by the wrong name.

**Left to the builder:** names of tables, routes and components, how the list is loaded without a query for each friend, and how the code travels through the tutorial.

## Documents that change with it

- `docs/IDENTITY.md`: beside "Ranks and player levels", the one exception, with Noah's limits on where it may appear
- `docs/spec.md`: the Friends page and Friend System sections, without the luck bonus and online status. The tables, the API and gifts.
- `docs/UI.md`: the new shared pieces and the sound decision
- `AGENTS.md`: Friends are no longer only a plan, and get a line in the table and a summary of their own
- `docs/features/`: packs, story and player data where they're no longer complete

## Tests

- **Rules, as pure functions:** both limits right before and after they end, codes typed in different ways, the level, the days, and what's hidden from whom
- **With Postgres:** the last of the five places taken by two at once, one request sent twice, the same pair added from both sides at once, a pack opened twice, somebody else's pack, and a removed player using a new code
- **What leaves the server:** no player id in any answer of the friends routes
