# The little shop, and your favorite masks

**Status:** approved by Noah on 2026-12-30, with every line in Appendix A of the plan and the four answers at the end. The game uses those lines word for word. Contains spoilers.

Play it: [mockup.html](2026-12-30-favorite-mask/mockup.html). Build it: [the plan](../plans/2026-12-30-favorite-mask.md).

## What Noah has decided

- The memory keeps "from all over the world".
- The full shelf's title: "Great and Noble Kanohi Collection Complete!" It replaces "Six Great Masks. Six Noble Masks."
- **Hearts, not paper tags**, on the top left of a picked mask. "Not for sale" is only said in the scene, straight after the memory. From then on they're **favorite masks**.
- The strength: each level of a Kaukau adds 2/3 of the normal chance and each level of a Ruru adds 1/4, up to 80% for each rarity.

## In short

When you own all six Great Masks and all six Noble Masks, you dream of a little shop. Then the shelf in the dream fills with your twelve masks, one by one. You're asked which ones you'd never sell, and you put a heart on one from each shelf. Those two are not for sale.

From then on the Ruru and the Kaukau, which used to look for anything new, look for those two. While somebody wears either one, a favorite turns up more often with every level they gain: from 1 in 6 up to **8 in 10** of its rarity.

The memory, the reason and the choice are one idea: *a collector who can't quite bring themselves to sell anything.*

It serves **Belonging** and **Destiny** (collecting was always part of you), **Playfulness** (a shop that won't sell), and the line in IDENTITY that a favorite needs no reason.

## What the sources say

| In the draft | Supported? |
|---|---|
| Takua had a small trade | **Yes.** The Great Archives lists "Takua's Trade Goods" under Ta-Metru among the contents of the 2004 guidebook *Metru Nui: City of Legends* ([source page](https://thegreatarchives.com/sources/bionicle-metru-nui-city-of-legends)). The book itself wasn't opened. |
| He collected things | **Yes, second hand.** The [Takua entry](https://thegreatarchives.com/encyclopedia/takua-takanuva), citing that section and the 2007 *BIONICLE Encyclopedia*, says he wasn't a very skilled toolmaker, loved to travel, gathered souvenirs and **traded** them from his home. |
| He was often missing from work | **Yes, in the original text.** *Legends of Metru Nui*, [chapter six](https://wallofhistory.com/read/?s=legendsofmetrunui6), has a whole squad of Nuurakh kept busy by his unscheduled travels. |
| "from all over the world" | **No.** The entry says the other metru, which are districts of one city. |
| Shelves, prices never written, wanting to keep things | **Ours.** No source opened says so. "Shop" is our word for a trade run from home. |
| Dreaming of it | **Ours**, though it fits: the Matoran wake on Mata Nui with everything new to them ([chapter nine](https://wallofhistory.com/read/bionicleadventures4legendsofmetrunui/chapternine/)). |
| The [Ruru](https://thegreatarchives.com/encyclopedia/ruru) sees in the dark, the [Kaukau](https://thegreatarchives.com/encyclopedia/kaukau) breathes underwater | **Yes.** |
| Either one *finds* masks | **Ours.** No source opened links them to searching. The game already gives them Discovery. |

Not checked: BIONICLEsector01 refused every page (403), and the *Mata Nui Online Game* walkthrough couldn't be read. Neither is relied on.

### The memory stays as it was

The sources only support one city, so "from every corner of it" was suggested. Noah kept "from all over the world": it's a dream, and a dream may exaggerate.

## Ideas weighed

### Why it happens in the world

| Idea | For | Against |
|---|---|---|
| **Not for sale.** The two searching masks learn what you'd keep. | Comes straight from the memory. Turns Discovery, which has just run out of things to find, into something new. | The link to searching is ours. |
| A suva that calls its kind | Suva are real shrines that hold Kanohi. | They serve Toa. It explains storage, not finding. Solemn, and nothing to do with the shop. |
| Villagers put them aside for you | Warm, **Belonging**. | Then why does wearing a Ruru matter? It makes packs feel like errands others run. |
| Whenua labels a shelf in the Archives | Echoes his approved line about a blank label. | He may not have joined, and it makes the collection his. |

### Where and how you choose

| Idea | For | Against |
|---|---|---|
| **A heart in the scene, and the same heart in the Collection** | You choose at the most exciting moment. Later it's where your masks already are, beside the color choice. | One more control in the mask's details. |
| Only in the Collection | Least to build. | The celebration ends by sending you elsewhere. |
| On your sheet on Home | Near the powers it depends on. | That sheet is about who wears what. A favorite isn't worn. |
| Ask whoever wears the Ruru or Kaukau | Charming. | Nobody may be wearing one, so it can't be the only way. |

### The celebration

| Idea | For | Against |
|---|---|---|
| **The shelf fills** | It *is* the collection: every mask you found, together for the first time. It becomes the question without changing the scene. | A new scene to build. |
| Everyone who joined gathers | Big, warm. | Looks like an arrival. Players have two to three Toa then, so it would feel half empty. |
| The crab delivers a sign | Funny. | The crab already brings packs for both sets. Small for the size of the moment. |
| Memory, then a card on Home | Calm, cheap. | What Noah asked not to have. |

### One favorite, or two?

**Two: one Common and one Rare.** With one, a Common is always the useful answer, as nearly every mask is a Common, and IDENTITY says the useful choice must never feel like the only right one. With two they never compete.

An earlier version had the Ruru find the Common and the Kaukau the Rare. It's neater to tell but worse to play: one of the two favorites would usually be asleep, and the player would have to remember which.

## The rule

1. The rarity is drawn as today. **The odds of a Rare or a Mythic don't change.**
2. The mask is drawn as today, and Discovery then tries for a new one as today.
3. If the result is a mask you already have, and that rarity has a favorite, it becomes the favorite with this chance:

```
lift  = sum over worn Kaukau of (2/3 × level × power) + over worn Ruru of (1/4 × level × power)
share = min(0.8, (1 + lift) / n)            n = the masks of that rarity, 6 today
favorite_chance = lift > 0 ? (share − 1/n) / (1 − 1/n) : 0
```

`power` is 1 or ½, as for every mask (`powerShare`). `share` is what the player sees: how much of a rarity is the favorite once they own all of it.

- **A new mask is never replaced.** So if a later collection adds masks, Discovery goes back to finding those first, and the favorites still turn up among the rest.
- **Nobody wears either mask:** the favorites rest. The hearts stay.
- **Only one is worn:** both favorites are looked for.
- **No favorite in that rarity:** that rarity is drawn as today, with the same random numbers in the same order.
- **Vahi** can't be a favorite.

| Pack | Favorites? |
|---|---|
| Ordinary, and called forward by Vahi | Yes. A certain Rare or better stays certain. |
| The crab's plain and better packs | Yes, same promise kept |
| A region's pack | **No.** It promises a Rare its Toa doesn't have. |
| The starter pack | No |
| A pack already looked into with an Akaku | **Keeps the masks it showed**, whatever is chosen afterwards. Leaving it for a new one draws with the favorites of that moment. |

Sending an open twice returns the saved masks, as today.

### How much more?

The favorite's share of its rarity, from the formula. Without either mask it's 16.7%.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Kaukau, full power | 28% | 39% | 50% | 61% | 72% | | | | | |
| Kaukau, half power | 22% | 28% | 33% | 39% | 44% | | | | | |
| Ruru, full power | 21% | 25% | 29% | 33% | 38% | 42% | 46% | 50% | 54% | 58% |
| Ruru, half power | 19% | 21% | 23% | 25% | 27% | 29% | 31% | 33% | 35% | 38% |

They add up: a Kaukau at level 3 and a Ruru at level 5, both at full power, give 71%. The most is 80%.

**Half power is Claude's reading.** Noah's numbers are taken as full power, which is how the Collection shows every mask.

### What it does over three months

120 simulated players in the whole engine, one visit a day, the same seeds each time, with protodermis passed on as below. All twelve masks came after 10 days (middle player). At that moment the middle player's favorites had a share of 34%, and on average 55% after 30 days, 68% after 60 and 75% after 90.

| 90 days after the twelfth mask | Today | First version (up to 58%) | **Noah's (up to 80%)** |
|---|---|---|---|
| Favorite Common's level (of 10) | 8.4 | 10 | 10 |
| Other Commons' level | 8.4 | 8.1 | 8.1 |
| Favorite Rare's level (of 5) | 2.3 | 3.9 | **4.2** |
| Other Rares' level | 2.3 | 1.9 | 1.8 |
| Copies of the favorite Rare found | 10 | 29 | **34** |
| Toa who have joined | 6.0 | 6.0 | 6.0 |
| Toa at full power | 4.2 | 3.1 | **2.7** |
| Second Toa at full power (middle player) | day 61 | day 72 | day 73 |
| Third Toa at full power (middle player) | day 74 | day 89 | **not within the time measured, about day 100** |

- **Arrivals** don't move.
- **Full power comes later**, as a Toa needs four *different* masks in their color, and most Rares are now the favorite. This only happens to those who pick a Rare, and clearing the heart undoes it from the next pack.
- **The later main memories were going to wait for the first, second and third Toa at full power.** They aren't built. With these numbers the third one could be a month or more late for somebody who doesn't know why. **Decided: Noah's numbers stay, and those memories get another trigger** when they're designed, one that a favorite can't slow down.
- **Hidden colors** come sooner if the favorite is the Huna, Hau or Pakari, as each copy is another try.
- The simulated players only ever put on a Kaukau and a Ruru and never chose masks for power, so read these as sizes, not dates.

### What the two masks say

Once the memory has been seen, the Kaukau's and Ruru's power is called **Favorite masks** instead of Discovery, with "+67% favorites" for a Kaukau at level 1 and "Increases chance of finding your favorite masks". Their descriptions end in "finding more of your favorite masks" instead of naming discovery. Until then they say what they say today. Discovery itself stays in the rules: it does nothing while every mask is owned, and works again for new masks in a later collection.

### A favorite at its highest level

The favorite Common gets there after about 47 days, and then its protodermis would do nothing. **So it passes it on**: to your lowest-level mask of the same rarity (then the one with the least protodermis, then catalogue order). The other Commons end up almost where they'd have been without a favorite. The favorite keeps bringing colors, copies and help, so it's never a wasted pick.

- What a favorite had saved up before stays where it is.
- If every mask of that rarity is at its highest level, nothing is passed on.
- The card says: **"Its protodermis went to your Miru."**
- A pack that is sent twice shows the same masks, without that line. The saved pulls have no place for it, and adding one isn't worth a second database change.

This is a task of its own in the plan. Noah approved it.

## When it comes

**Straight after the pack that completes the twelve**, once that pack is closed and anyone who arrived with it has been met. It doesn't wait for the 20 hours that rest between memories: the moment is about *this* pack. If another memory is still unseen, that one goes first and the shop comes with the next pack.

- Ready once the moments `all-commons` and `all-rares` both exist. They're already saved for every player.
- **Players who already own all twelve** get it after their next pack, or on a visit to Home when nothing has happened in the story for the usual rest.
- The crab's packs can bring it too, as they can hold the twelfth mask. Other memories still never come with them.
- Later memories rest 20 hours after it, as after any memory.
- It has no gift. The crab already brings one for each set.
- Until its scene has been seen, nothing changes and nothing hints at it: no draw, no control in the Collection, and `/api/me` says `favorites: null`.

## The scene

One memory in four parts, on the usual pale page. A press fast forwards, as in every scene.

**1. The dream.** You in your old mask, the words typed, the title under them. Exactly like the other memories, so what follows is a surprise.

**2. The shelf fills.** Two long pale shelves. Your masks come toward you and are set down one after another, in the colors you chose: the six Noble Masks below, then the six Great Masks above. Each lands with a wooden note, one step higher than the last. When the twelfth stands there, a chord rings, a wave runs along the shelves, light crosses the wood and a burst of colored pixels opens behind them. About 3.5 seconds to there, then:

> **Great and Noble Kanohi Collection Complete!** (Noah's, in a smaller size on a phone so that it fits three lines)
> You have every one of them. The shelf is only just long enough.

**3. The question.** The shelf stays exactly where it is.

> **Which ones would you never sell?**
> Pick one from each shelf.

A picked mask rises a little with a heart on its top left. Pressing it again puts it back. Underneath: *Huna and Hau are not for sale.* Then **Keep these**, or **Keep this one** with one, or **Decide later**. One is enough. Nothing is picked for you.

**4. What it means.** Your two masks, large, with their hearts.

> The Ruru sees in the dark. The Kaukau breathes underwater.
>
> They used to look for anything new. Now they know what you like.

And small, as a rule: *Huna and Hau are your favorite masks now. While someone wears a Ruru or a Kaukau, you'll find many more of them. You can change your favorites in your Collection whenever you like.*

If nobody wears either: *Nobody is wearing one yet.*, with **Who wears the Kaukau?** and **Who wears the Ruru?** for the ones you own. They use the same sheet as elsewhere.

| State | What happens |
|---|---|
| **Decide later** | The scene ends and counts as seen. The Collection now has the control. Nothing reminds you. |
| Saving fails | The error under the buttons, the picks kept, the buttons ready again |
| The page is closed before the end | The memory plays again next time. A favorite already kept counts from then on, and shows in the Collection once the memory has been seen. |
| Read again in the Chronicle | Only the memory's words, like the others |

### How big?

IDENTITY keeps pages calm and leaves the show to moments the player starts. This follows from a pack they opened, happens once ever, and takes less time than opening a pack. It uses the burst that a region's title already has. No screen shake, no dark, no counting, no "100%". Its one exclamation mark is Noah's. **It's bigger than a new Rare and smaller than a Mythic.**

### Motion, sound, screen readers

- **Reduced motion:** the words fade in whole, the shelf is there full, one chord plays, and nothing moves, bursts or shines.
- **Two new sounds**, in the game's scale. `shelved`: a small wooden note for each mask, rising, moving from left to right. `fullShelf`: a drum, three low bowls and four bright notes. They play as the masks land. With reduced motion only `fullShelf`.
- **Keeping a favorite** reuses `named`, the two notes of writing down a name. Taking one off is silent. The memory has only the voice of its typed words.
- **Screen readers:** each part is a dialog named "The little shop". The shelf filling is decoration, and its heading is what's read. In the question, each shelf is a group ("Great Masks", "Noble Masks") of toggle buttons named after their masks, and what's picked is announced.
- Masks on the shelves are 52 × 48 on a phone 375 wide, more than the 44 a thumb needs. All of it fits without scrolling on a phone 667 tall, up to the last part.

## Changing it later

In the **Collection**, under a mask's name and rarity:

| State | Shows |
|---|---|
| Not a favorite | A button with an empty heart, **Make it a favorite** |
| … and another of its rarity is | The same, with *It takes the place of your Huna.* |
| A favorite | A red heart and **Favorite mask**, and *You find many more of these. Tap to undo.* |
| … while nobody wears a Ruru or Kaukau | *Nobody is wearing a Ruru or a Kaukau, so nobody is looking for it.* |
| Vahi, or the memory hasn't been seen | Nothing at all |

A small heart sits on the top left of the favorite in the strip of masks, and its name there ends in ", a favorite" for screen readers. The change shows at once and goes back if it can't be saved, like a color. It's free and can be done any time, to the next unopened pack.

In **Your powers**, the row for Discovery becomes **Favorite masks**, with a total such as "+117%", a bar up to the most that counts (380%, which is 80%), and *How much more often your favorites turn up.* Reading only, as today.

## How it's stored

**One new column, added:** `favoriteMasks TEXT[]`, empty by default, on `UserPackProgress`. That's the row every open already locks, and `waitingLook` sits there for the same reason. The favorites are read and saved by their own two functions, so saving the timer can't undo them.

No database change was possible, but not clean: moments of the story can't be changed once saved, `CompanyMember` rows would mean inventing characters who aren't there, and reading the newest event would turn a log into a setting.

| Who meets the new data | What happens |
|---|---|
| The version before this one, on the same database | Never reads the column. Ignores a memory it doesn't know (since pull request 57) |
| A page left open since before | Drops the scene it doesn't know, unseen. It plays after a reload. |
| This version, before the SQL has run | Would fail. The production build checks for it and stops, so **run the SQL first**, as the README says. |
| A guest who makes an account | Keeps them. It's the same player. |

**The server decides.** A choice is only accepted if the memory has been reached, the mask is owned and is of that rarity. There's no other way to a favorite than the scene, or the Collection once the scene has been seen, so a draw simply uses the favorites that are saved. That way a crab's pack that opens right after the scene already counts them. The browser gets the two ids and never a chance.

## What Noah decided last

Answered on 2026-12-30:

1. **Two favorites, one Common and one Rare:** yes.
2. **Another trigger for the later main memories**, since a Rare favorite slows full power down: yes. They're chosen when those memories are designed, and aren't part of this feature.
3. **A favorite at its highest level passes its protodermis on:** yes.
4. **The shop skips the 20 hours of rest between memories:** yes.
5. **Every line in Appendix A of the plan:** approved.
