# Product Spec — MVP

## Overview / Goals

- Deliver a web-first, mobile-portable MVP where collecting masks is the central loop.
- Fast vertical slice: pack openings, collection UI, leveling via duplicates, minimal social bonuses, no visible currency.
- Assets: 2D sprite-based masks; design asset model so swapping to 3D later is smooth.

## UX Flows (user-facing)

### 1. Onboarding (first run)

- Create account / anonymous local guest option (persist to server when signed in).
- Short tutorial, with its text typed out and everything else waiting for it: four black slides tell the legend, then you wake on the beach, find six masks, and claim one, which brings its Toa. A starter pack follows, and its Turaga arrive after it. Then you're on Home, as a guest or not.
- The picker says what each mask does, but not how rare it is or whose it was.
- The rules are explained later, by six lessons that each show once: packs on Home, powers in the Collection, choosing a wearer, a new color, a mask found again, and a friend's full power. One at a time, never over a pack or a scene. They start when a player first finishes the tutorial, so whoever finished it before there were lessons gets none.
- A guest is offered an account on Home, once no story or lesson is there.

### 2. Main screen

- Top: timers / pack progress (1 free pack every 6 hours baseline).
- Large center: the pack. Pressing it opens it, and it's faded while none are ready. It has no button beside it, only its name, "Open pack", for screen readers. With more than one ready it's a stack, with the number on the front pack. At most four show behind the first; after that only the number goes up.
- Under the timer, only while you wear Vahi: **Call time forward**, or when you can next use it. See [Vahi](#vahi-calls-time-forward).
- Below it: the crab, when it has a gift pack for you.
- Middle: your company. You above your reflection, then six villages with their Toa and Turaga. Press your portrait to change masks. A Toa or Turaga you haven't met is a shape in the mist. A village can also hold a companion, once you've met them: its row of heads scrolls sideways to show them.
- Once the map is unlocked, a bubble at the upper right of your portrait opens it. It says **Exploring Mata Nui** for the whole island or names the region, such as **Exploring Onu-Wahi**.
- Under your portrait, **Your powers** opens a sheet with everything the company's masks give, added up to their limits: each total, who gives it, and how much of it is theirs (`lib/powers.ts`). It's only for reading. The button is there once someone you've met gives a power.
- Under the villages, once all six have called you their ally and the last of those scenes is over: **Explore Mata Nui**. It opens the map over the whole screen, where you choose a region or go back to the whole island. See [exploring a region](#exploring-a-region). A choice shows at once, and goes back if the server refuses it, with the reason.
- Under that, once you've found the shrine: **Save or switch masks**. See [saved sets](#saved-sets).
- Bottom nav: Home, Collection, Chronicle, Friends, Settings.

### 3. Pack opening

- Player taps the pack (when one is ready). Pack UI animates, reveals 2 masks sequentially (or simultaneously), each has rarity glow + color variant visuals.
- After reveal: if a mask is duplicate, show "+X Protodermis" toast and immediate leveling update if threshold reached.
- If new mask: adds to collection, shows a big reveal card with rotate/zoom on the 2D hero (possible fake rotation with multiple pre-renders later).
- Provide "Equip" and "Close" on reveal card.

#### Vahi calls time forward

- While you wear Vahi, you can call time forward: a pack opens on the spot. It never goes into storage, so you can't keep it for when you wear another mask. That's the price: your own place gives no other power to that pack. Your friends' powers count.
- One use at level 1, two at level 2, three at level 3. Each returns 20 hours after it was spent, whether or not you still wear Vahi.
- It doesn't touch the pack timer or the stored packs, and works with full storage. Otherwise it's an ordinary pack, and counts toward the guaranteed Rare. An Akaku can't look into it.
- Uses are counted from the saved `time_call` events (`lib/timeCalls.ts`), so those have to be kept for at least 20 hours.

### 4. Collection page

For looking and reading. Nobody is equipped here.

- How many masks and colors you've found. Gray counts once it's found.
- A strip of every mask you've found, in the color you chose for it, with its level and a dot for each color you've found it in. Nothing there says a mask has more colors to find. On a wide screen the masks are shared evenly between rows. While any are missing it ends in one plain mask shape with a question mark. A line under it hints at how many are left, and never says how many or which: "An island of masks to discover" (6 or more left), "Secrets remain in Mata Nui" (3 to 5) or "Something ancient is still waiting" (1 or 2).
- The picked mask, large and in 3D. It opens on the one you wear, or else the first.
- About that mask: rarity, who wears it, the colors you've found, level and protodermis, what it gives at full power, its description and who first wore it, once you've met them.
- Picking a color changes how the mask is displayed, not what anyone wears.
- Once the memory of the little shop has been seen: a button that makes the mask your favorite of its rarity, or undoes it. It says whose place the mask takes, or that nobody is looking for it while nobody wears a Kaukau or a Ruru. Never for Vahi. A heart marks the favorites in the strip.

### 5. Equip

Masks are put on at Home: by opening a character there, or right after a pack with a new mask or color.

Up to sixteen characters each wear one mask (`lib/company/`):

| Who | When | Wears | Full power |
|---|---|---|---|
| You | From the start | Any mask, in any color you own | Once you own Vahi |
| 6 Toa | With your first Rare in their color | Rares in their color | With 4 masks in their color, or always in their own Great Mask |
| 6 Turaga | With your first Common in their color | Commons in their color | With all 6 masks in their color |
| 3 companions | With one hidden color each, once you're an ally of their village | Only that mask, in that color | A small, fixed power at any level |

- Your own sheet lets you try masks on first. What it shows is what you'd really get, in a color that's free and with your share of the power. Trying on is never sent to the server. Only **Wear mask** or **Put your old mask back on** saves it.
- Without full power, a mask gives half of its power.
- Nobody can take or borrow a companion's mask: it isn't offered to them, and it stays theirs.
- Each color counts as its own mask. Two characters can wear the same mask in different colors, never in the same one.
- Toa and Turaga always wear something. Only you can take a mask off, which puts your old one back on: a pale blue Pakari without power.
- Gray is a color like any other: you have it once you've found the mask in gray. A mask found in red can only be worn in red, so while a friend wears it, you can't. Masks from before this rule keep the gray they always had (`legacy_gray`).
- If you give a friend the color you're wearing, yours turns gray and keeps its power, if you've found gray. Otherwise your old mask goes back on. The list says which before you choose.
- The same goes if someone arrives in the very mask and color you're wearing. This costs no stored pack.
- Nuju originally wore a light gray Matatu. Like every Common, it comes in gray, orange, periwinkle, lime, tan, light gray and dark gray.
- Powers add up, each to a limit: see "Buff scaling by level".
- A change that lowers pack storage costs only the packs in the room it takes away, and only after the player confirms.

#### Saved sets

The shrine keeps three sets of what the whole company wears, and puts one on everyone at once (`lib/company/sets.ts`, `savedSets.ts`).

- It's found with the 30th change of masks (`SHRINE_AFTER`), for anyone in the company. Every `equip` event counts, also from before the shrine existed, and those are counted on a visit to Home. A short scene then plays once, after the ferry and before a memory, never in the tutorial. Until it's over, nothing hints at the shrine. It isn't in the Chronicle.
- The three places have no names or numbers. A set shows your head and the one or two powers closest to their limits, by today's levels. Opening it shows everyone else.
- A set only says who wears what, in which color. Nothing leaves the collection, and saving or replacing a set never costs a mask.
- What you wear can be saved in any place while it isn't saved in one yet. On a full place, the player is asked first.
- Whoever joined after a set was saved keeps what they're wearing, and so does anyone whose saved mask can't be worn anymore. If someone else has your mask in that color, you wear it in gray, or your old mask.
- "Wearing now" means that putting the set on would change nothing.
- A switch is all or nothing. If it would cost stored packs, it asks once, about the end result.
- Nobody whose arrival hasn't been shown is in the popup, named, or counted in a set's powers.
- A switch is a `wear_set` event and not an `equip`.

Whoever joins gets a short scene, shown once. Every moment of the story is saved the first time it's reached (`lib/story/entries.ts`).

### 6. The Chronicle and the crab's packs

The Chronicle (`/chronicle`) is the story so far, newest first, with the dates of the player's own time zone. Moments from before the story was saved come last, without a date. At the top are at most three things that aren't written yet: the closest one of each kind.

| Chapter | Moments | The crab brings |
|---|---|---|
| Arrivals | Each Toa, Turaga and companion who joins | A pack for Nokama, nothing for the others |
| Allies | Both the Toa and the Turaga of a region have joined | A pack in their colors: one Common in the Turaga's, one Rare in the Toa's that the Toa doesn't have yet, until they have all 6 |
| The ferry | Nokama's request; the first crossing | A pack each |
| Memories | Eight side memories | Nothing |
| Favor | Each one's full power | Nothing |
| Discoveries | All six Commons; all six Rares | A pack; a better pack |
| Colors | A mask in the six colors that Toa or Turaga wear | A pack for a Common, a better one for a Rare |
| Mastery | A Common at levels 5, 6, 7, 8 and 10; a Rare at 2, 3 and 5 | A pack for a Common, a better one for a Rare |

- A gift pack holds 2 masks and doesn't touch the pack timer, the stored packs or the pity counter. A better one has at least one Rare or Mythic.
- The first mask to reach level 2, having an account and having a first friend each bring a pack without an entry in the Chronicle. A guest gets the second when they link an account. The third doesn't count toward Naming day.
- Packs from friends come after all of the crab's own, and are never opened straight after another pack, as only their card on Home says who sent them. See [Friend System](#friend-system).
- **Sounds of Mata Nui** awards one gift pack per player with both music and sound effects on. Home checks after the tutorial and on return. Enabling the last switch in Settings takes the player Home for the scene. Swiping across the pack or choosing “Open for me” opens that specific gift on the achievement screen. An unopened pack waits with the crab. Like a regional gift, it doesn't count as a visit from the crab and has no effect on the timer or pity counter. Like the account gift, it adds no Chronicle entry.
- Players who qualified before these packs existed get them too on their next visit.
- It can't be looked into: that's for stored packs.
- Each opens once, and none expires. The crab shows them one at a time on Home, the one that has waited longest first.
- A region's pack is a gift from its Toa, and opens straight after the scene that calls you its ally. With several in a row, each scene is followed by its own pack, and closing that goes on to the next. One that was skipped or couldn't be opened waits with the crab, like any other. It doesn't count as a visit from the crab (`app/lib/crabPacks.ts`).
- A moment whose scene hasn't been shown yet isn't in the Chronicle, and nothing there names anyone the player hasn't met.
- Friends are drawn in what they wear now. Only the entry for a Turaga's full power shows them in their original mask and color, whatever they wear. Among what isn't written yet they still wear their current one (`app/chronicle/components/EntryArt.tsx`).
- After Nokama's arrival come two moments that no mask unlocks: she asks for a drawing (`ferry:request`), and you turn up to draw (`ferry:crossing`). When the second is over, the player is the Chronicler. Each comes as a scene over Home after the next pack, once the one before it is over, or with a visit to Home when that was three days ago.
- Whoever met Nokama before the ferry existed was made the Chronicler then, and stays it. The rules are in `lib/story/ferry.ts`.
- Memories (`lib/story/memories.ts`) are eight short things that come back to you: The wrong size, The first morning, Naming day, A question for Gali, The starfish, Seven sets of footprints, The new move and The little shop.
  - Each is a scene over Home once, with its words typed out, after everyone else and after the ferry, one at a time: the first one waiting in that order plays, and the rest keep waiting. None plays in the tutorial.
  - Until its scene is over, a memory is nowhere else: not in the Chronicle or among what isn't written yet. It brings no gift and no lesson, and is never announced beforehand.
  - In the Chronicle it has its title and its day, next to your head in your old mask, or the crab for Naming day.
  - On Naming day the player types a name for the crab, of up to 24 characters. Whatever it is, the crab is called Pewku. The typed name is only shown in that scene, and never leaves the page (`lib/story/naming.ts`).
  - Each is ready once this is true. Players who got that far before memories existed count too, except for The wrong size: whoever had already taken their Pakari off by then has to wear one again.

    | Memory | Ready when |
    |---|---|
    | The wrong size | You have worn a Pakari from your collection, in any color. A friend wearing one doesn't count, and neither does your old mask. |
    | The first morning | The scene that calls you an ally of the Ta-Matoran has been shown |
    | Naming day | You have opened 8 of the crab's packs. A region's pack doesn't count, and neither do a friend's or the one for a first friend. |
    | A question for Gali | You have found three Kaukau, in any colors, and Gali's arrival has been shown |
    | The starfish | The scene that calls you an ally of the Ga-Matoran has been shown |
    | Seven sets of footprints | The arrivals of all six Toa have been shown |
    | The new move | The scene that calls you an ally of the Po-Matoran has been shown |
    | The little shop | You have every Common and every Rare. Whoever arrives with the last one still goes first. |

  - They take turns (`lib/story/memoryTurns.ts`). After an ordinary pack or one that Vahi calls forward, the first ready one in the order of this table is saved, dated that day. The crab's packs and a region's never bring one, apart from The little shop.
  - None is saved while any scene is still to be shown, another memory included, or within 20 hours after the last memory's scene. So nobody gets several at once, however much is ready.
  - The little shop has its own turn (`advanceShop`). It's saved straight after the pack that completes the twelve, whichever kind that is, even if another memory's scene was over less than 20 hours ago or the pack brings an arrival. It only waits while another memory is still to be shown, and then comes with the next pack. Whoever had all twelve before gets it with their next pack, or on a visit to Home like the others, before any that are also ready. The next memory rests 20 hours after it. It lets the player choose their favorite masks, see "Favorite masks" below.
  - Once no moment of the story has been reached or shown for three days, a visit to Home can bring one too. Lessons don't count as moments.
- Your own sheet on Home links to the story of the mask you've picked. Every mask has one from its first copy, apart from the entries above and not in the Chronicle. While anyone it names hasn't joined, it's told without names (`lib/story/maskStories.ts`).
- Your old mask links to a memory instead: the first ferry once its scene is over, and the beach before that. While the tutorial isn't finished there's no beach to go back to. Whoever was the Chronicler before the ferry existed isn't told a second time that they are. Reading changes nothing (`app/lib/reflection.ts`).
- Which moments exist and what they need is in `lib/story/entries.ts`, those of allies, the first level and the account in `lib/story/milestones.ts`, what the page may show in `lib/story/chronicle.ts`.

### 7. Friends page

- At the top are your own code with **Share**, your name and **Change code**, then a field for a friend's code or their whole link. Without a name there's only the field for one, as a code comes with the name. Without a mask nobody can be added yet.
- Each friend is a row: their head in the mask they wear, their name, a dot for each character who has joined them, and their level. The newest friend is first.
- The row and sheet show the eye color your friend chose in Settings whenever you can see their mask.
- A row opens a sheet with their days on the island, how many different masks they've found, their favorites, **Send a pack** and **Remove**. Removing and changing the code ask first.
- What the viewer hasn't found is left out by the server (`lib/friends/card.ts`). A mask is the gray shape with a question mark, and a hidden color is gray. There are no dots for characters they haven't met, no Vahi among the number of masks, and no favorites before the memory of the little shop.
- A level is the levels of all masks a player owns, added up. It's shown here and, for your own, in Settings, and nowhere else. Nothing depends on it.
- **A link** (`/friends?code=…`) never adds anyone by itself. It asks "Add Noah?" with **Add** and **Not now**, and for a name if the player has none. A new player goes through the tutorial first: the code is kept for 30 days, and Home asks once the tutorial is finished and nothing else is playing. Either answer puts it away.

## Core Data Model (DB tables / key fields)

Use relational DB (Postgres) or document store with equivalent fields.

### Tables / Collections

#### `users`

- `id` (UUID)
- `username`
- `email` (nullable)
- `created_at`
- `last_active_at`
- `eyeColor` (text, initially `default`) holds the eye color chosen in Settings. Guests keep it when they link their player to an account.
- `settings` (json) — display options, variant toggles
- `friend_name`, `friend_code` (unique) — both null until the player chooses a name

#### `masks` (master catalog — immutable once published for a generation)

- `mask_id` (string, e.g., 1)
- `generation` (int)
- `name`
- `base_rarity` (enum: COMMON, RARE, MYTHIC)
- `base_color_distribution` (json — standard:80, others:4 each)
- `base_image_ids` (dict of color -> asset ID, or sprite sheet reference)
- `buff_type` (enum: PACK_LUCK, TIMER_SPEED, DUPLICATE_EFF, DISCOVERY, INSPECTION, VISUAL)
- `buff_base_value` (float — base per level coefficient)
- `max_level` (int) — see Level caps
- `description`
- `is_unique_mythic` (bool) — true for single signature mythics (Vahi) (still leveled but very slow)

#### `user_masks` (one row per user-mask)

- `id`
- `user_id`
- `mask_id`
- `owned_count` (int) — how many copies pulled
- `essence` (int) — accumulated protodermis (auto from duplicates)
- `level` (int)
- `equipped_slot` (enum: NONE, TOA, TURAGA) — from before the company. Read once, on a player's first visit since, and never written.
- `unlocked_colors` (array) — the colors found for this mask, with gray as `standard`
- `legacy_gray` (bool) — true for a row from before gray had to be found, or one that older code made. Such a mask has gray too, unless it's a Mythic. The next save writes gray into `unlocked_colors` and sets this to false.
- `last_acquired_at`

#### `company_members`

- `id`
- `user_id`
- `character` (string) — `you`, or a name from `lib/company/cast.ts`; one row per player and character
- `mask_id`, `color` (both null when you wear your old mask) — one row per player, mask and color

A newer version may have saved characters, keys or colors this one doesn't know. They're ignored, and never deleted or changed.

#### `saved_sets`

- `user_id`
- `place` (0 to 2) — one row per player and place
- `worn` (JSON) — who wears what, as `[{ character, worn: { mask_id, color } | null }]`. Characters this version doesn't know stay in it and are ignored.

#### `story_entries`

- `id`
- `user_id`
- `key` (string) — such as `joined:tahu`; one row per player and key. Besides the moments, `ferry:asked` marks that Nokama's arrival ended without giving the title, `wore:pakari` that you have worn a Pakari from your collection, `shrine:found` that the shrine's scene was reached, `lessons:begin` that the player gets lessons, and `lesson:packs` and the like that one was shown.
- `reached_at` — null if it was reached before the story was saved
- `seen_at` — null until its scene has been shown
- `gift_opened_at` — null until its gift pack is opened. Set once, in the same transaction that saves the masks.

#### `friendships`

- `id` — the only id of a friend that reaches a browser
- `user_a_id`, `user_b_id` — one row per pair, the id that sorts first as `a`
- `created_at` — starts again when someone is added back
- `ended_at`, `ended_by_id` — null while they're friends. Only whoever ended it can add the other back.

#### `friend_packs`

- `id`
- `sender_id`, `receiver_id`
- `sender_name` — their name when they sent it
- `client_request_id` — unique per sender, so a pack can't be sent twice by accident
- `sent_at` — both limits are counted from this
- `opened_at` — null until it's opened

#### `packs` (catalog of pack types — MVP has one free pack type)

- `pack_id` (string)
- `name`
- `masks_per_pack` (2)
- `guaranteed_min_rarity_floor` (COMMON default)
- `featured_generation` (optional)

#### `user_pack_progress`

- `user_id`
- `pack_id`
- `fractional_units` (int) — invisible units collected towards pack
- `last_unit_ts` (timestamp)
- `pity_counter` (int) — packs opened since last rare+
- `waiting_look` (array) — ids of the two masks a look has found, until the player keeps or swaps that pack. Only a look or an open may write it.
- `favorite_masks` (array) — ids of the masks the player has marked as favorites, at most one Common and one Rare. Only choosing favorites may write it.
- `exploring` (string or null) — key of the region the player explores (`lib/exploration/regions.ts`), or null for the whole island. Only choosing a region may write it.
- `waiting_colors` (array) — the colors promised to the masks of `waiting_look`, each with its mask: `"3:blue"`, or `"3:"` if none is. They only count if every id matches the look, in order (`lib/packs/promises.ts`). Written with the look. Opening a stored or called pack also clears any that no look is waiting for.

#### `events` (telemetry)

- `event_id`
- `user_id`
- `type`
- `payload`
- `timestamp`

## Asset Model (2D now; 3D-ready)

Master `mask_id` is canonical.

For each mask:
- **2D asset set**: `mask_id_hero.png` (alpha), `mask_id_sprite_sheet.png` (all variants), `mask_id_pre_renders/angle_0..7.png` (optional for fake rotation).
- **Future 3D mapping**: `mask_id_glb` (placeholder URL or null)
- Asset metadata includes pivot point, recommended camera distance, and canonical lighting direction.

All assets referenced by `mask_id` so swapping to 3D is replacing asset references only.

## Pack Drop Algorithm (deterministic logic)

This must be implemented server-side.

### Per mask draw

**Raw probabilities per mask:**
- P(MYTHIC) = 0.005
- P(RARE) = 0.05
- P(COMMON) = 0.945

For ordinary colors, let `b` be the company's color bonus and `n` the number of missing nonstandard colors. Standard gray has weight `0.6 - 0.4 × b`. The original color, if missing, has weight `0.2 × (1 + b)`. Each other missing color has weight `0.2 × (1 + b) / n`. Normalize the available weights. At +150% gray drops out until all nonstandard colors have been found. Vahi is always gold, and regional packs fix the colors.

### Hidden colors

A companion's color can turn up on their mask once two things have been seen (`lib/story/memories.ts`): their memory, and the scene for becoming an ally of their village, which needs both its Toa and its Turaga.

| Companion | Mask | Color | Memory | Ally of | Chance each time the mask is drawn |
|---|---|---|---|---|---|
| Onepu | Pakari | Purple | The wrong size | Onu-Wahi | 20% |
| Jaller | Hau | Yellow | The first morning | Ta-Wahi | 20% |
| Maku | Huna | Blue | Seven sets of footprints | Ga-Wahi | 1.5% |

- It's only tried on a mask you already have, in a color you haven't found. A mask found earlier in the same pack counts. If it misses, the color is drawn as usual.
- Ordinary packs, packs called forward and the crab's packs can hold one. The starter pack and a region's pack can't.
- Neither the count toward a certain Rare nor new color power changes the chance. Finding a hidden color doesn't change that count either: the pack counts as any other with the same masks.
- Nothing tells the browser that one is possible: not `/api/me`, and not a look into a pack.

### Exploring a region

After the sixth village alliance a player can explore one of the six regions, until they pick another or go back to the whole island. Their packs then favor its two colors. They choose it on [the map](UI.md#shared-vocabulary), which Home opens. The design is in [Mata Nui exploration](superpowers/specs/2026-12-31-mata-nui-exploration-proposal.md), and the rules are in `lib/exploration/`.

| Pack | While exploring |
|---|---|
| Stored, and called forward by Vahi | Found in the region |
| Starter, the crab's, a region's Toa's, Sounds of Mata Nui, a friend's | As always |
| Already looked into with an Akaku | Keeps its masks and promised colors. Swapping it finds a new one in the region |

On the whole island every pack is drawn as always, with the same random numbers in the same order. So is one for a region this version doesn't know.

For each mask of a pack found in a region:

1. **Rarity** is drawn as always. The Rare that's due stays certain, and the pack counts toward the next one as always. A Common is never promoted to a Rare, and a Rare never becomes a Common.
2. **The mask** is drawn as always, and Discovery then tries for a new type. Once every type of the rarity is owned, it isn't tried.
3. **The search.** A mask is missing if it was never found in the region's color for its rarity: the Turaga's for a Common, the Toa's for a Rare. If the drawn mask isn't missing, and another of its rarity is, it has one chance of 50% (`LOCAL_SEARCH_CHANCE`) to become one that is. That mask is promised the region's color. Discovery doesn't change the 50%.
4. **A favorite** can only take the place of a mask in its own group, missing or not, so it never undoes a search.
5. **The color**, unless it was promised: a [hidden color](#hidden-colors) is tried first, wherever it's from. Then the region's color has a chance of `0.5 × (1 + Color variants / 1.5)`, and gray has the rest. Nothing else can turn up, and it doesn't matter what was found before.

| Color variants | +0% | +50% | +100% | +150% |
|---|---|---|---|---|
| Region's color | 50% | 66.7% | 83.3% | 100% |

Vahi is always gold.

**Promises.** A look saves its promised colors with its masks (`waiting_colors`). They're kept when that pack is opened, even if the player is somewhere else by then or has found that color since. The page is never told: not in a look, an error or `/api/me`. They only count for the look they were made for, and every stored or called pack clears any that no look is waiting for.

**A finished village.** Once all twelve are found, six Commons in the Turaga's color and six Rares in the Toa's, a duplicate of the village's own two masks gives more in a pack found there, in any color: `round(200 × (1 + company bonus))`, up to 800. A first copy still gives nothing, and a full favorite passes the whole amount on. What counts is how things were just before the pack was opened, so the pack that finishes a village still gives the usual amount, and a look is settled when it opens.

On the map, a Toa or a Turaga leaves one thing in their region for good once all six of their masks are found in their color, and with both the village lights up. Nothing is saved: the map works it out from what was found, so an old save shows it at once.

### For 2 masks per pack

Roll each position's rarity separately. For mask selection, the first result counts as owned by the second draw. Both positions use the same company powers.

**Quick probabilities:**
- Mythic per pack ≈ 1 - (1 - 0.005)^2 = 0.009975 (~0.9975%).
- At least one rare+ per pack ≈ 1 - (1 - 0.055)^2 = 10.6975%.

### Pity

Track `user_pack_progress.pity_counter` = number of packs opened since last rare+ (rare or mythic).

If `pity_counter >= 20` then for the next pack increase rarities so at least one mask is guaranteed to be Rare or higher; implement by forcing one mask draw to do: sample rarities with chance adjusted to make rare+ guaranteed (i.e. re-roll rarities until rare+ drawn) — then reset `pity_counter` to 0.

Update `pity_counter` on each pack open accordingly.

### Buffs that modify the draw

Buffs (pack luck / discovery) apply before draw by adjusting effective probabilities:

- **Pack luck**: increase P(RARE) and P(MYTHIC) proportionally while decreasing P(COMMON) to keep sum=1.
- **Discovery** (new vs duplicate): use after-draw reroll that favors masks user doesn't own (see "Discovery logic" below).

Every power has a limit for all of a player's masks together (`POWER_LIMITS` in `lib/constants.ts`).

#### X-ray (Akaku)

An Akaku sees into 10% of packs per level, at its wearer's full or half power. It's pure chance. The server rolls it when a pack is opened:

1. A look draws which masks are in the pack, saves them, and shows them to the player with their rarity, level and how many colors are left to find. While exploring there's no count: a mask the player has, but not in the region's color for its rarity, says that color is missing, and any other says nothing. The pack isn't spent, and its colors aren't drawn yet, so a look can't give them away. While [exploring](#exploring-a-region), one can already be promised, which the player isn't told.
2. The player keeps the pack, or swaps it for a new one with the normal odds, which can't be looked into.
3. Until then the same look comes back, whatever else happens: at most one waits per player.

Only the pack that's opened counts toward pity. The starter pack never gets a look.

#### Rarity odds

For ordinary draws, multiply the base Rare and Mythic probabilities by `1 + company bonus`. Common takes the remainder. At +100%, each draw has a 10% chance of Rare and a 1% chance of Mythic. A guaranteed Rare-or-better position keeps the same Rare-to-Mythic ratio of 10 to 1.

## Duplicate → Protodermis → Leveling (rules & formulas)

### Protodermis from pulls

The first copy awards nothing. Each duplicate, even in a new color or in the same pack, awards `round(100 × (1 + company bonus))`. Round once, with half points rounding up. A max-level favorite can pass the full amount to another mask of the same rarity. See [Favorite masks](#favorite-masks). A finished village's own two masks give more in a pack found there. See [Exploring a region](#exploring-a-region).

### Level costs

Each level costs the base amount for that rarity multiplied by the current level. Spend only the cost and carry forward the remainder.

| Rarity | Base cost | Maximum level | Total cost from level 1 |
| --- | ---: | ---: | ---: |
| Common | 500 | 10 | 22,500 |
| Rare | 300 | 5 | 3,000 |
| Mythic | 400 | 3 | 1,200 |

On the next visit, apply any levels already earned from saved Protodermis under the pack lock and grant newly reached gifts once. Existing levels stay earned. Previously spent Protodermis stays spent.

### Buff scaling by level

Each wearer gives the per-level amount times the mask's shared level, halved at half power. Companions keep their fixed contributions. Add everyone's contributions before applying the company limit.

| Power | Toa mask per level | Turaga mask per level | Company limit |
| --- | --- | --- | --- |
| Storage | Hau +1 | Matatu +0.5 | +10 whole packs, rounded down after adding |
| Pack speed | Kakama +10% | Mahiki +4% | +200%, one pack every 2 hours by default |
| Rarity odds | Pakari +10% | Komau +4% | +100% relative to base |
| Discovery | Kaukau +10% | Ruru +4% | 50% per reroll, with separate [favorite rules](#favorite-masks) |
| Color variants | — | Huna +5% | +150% |
| Protodermis | Miru +25% | Rau +10% | +300%, or 400 per duplicate, and 800 for [a finished village's own two](#exploring-a-region) |
| X-ray | Akaku +10% | — | 50% of stored packs |
| Time | — | — | Only you can wear Vahi, with 1 use per level up to 3 |

## Discovery logic (favor new masks)

After a mask is drawn by rarity, do a "discovery check": if the player doesn't own it, it's new, and it's kept. Discovery never rerolls a new mask. If they own it, it's a duplicate, in any color: colors are drawn later, and Discovery doesn't change their odds. A mask found earlier in the same pack counts as owned.

If the user has Discovery buffs, then with some probability you can attempt to re-roll duplicates into new mask draws of the same rarity pool:

```
probability_of_reroll = min(DiscoveryBonus, 0.5) — cap at 50% chance to reroll a duplicate.
```

If reroll triggers, sample again from the same rarity, without the duplicate just drawn, but prefer masks user does not own. Stop at the first new mask, or when a reroll doesn't trigger.

**Implementation note:** discovery rerolls must eventually stop after X attempts to avoid infinite loops (MVP limit 3 attempts).

While [exploring a region](#exploring-a-region), Discovery isn't tried once every type of the rarity is owned, and a search for the region's color follows it.

So more Discovery never makes a new mask less likely. The chance that a mask is new, in a rarity of six:

| Owned | No bonus | 10% | 25% | 50% |
|---|---|---|---|---|
| 0 | 100% | 100% | 100% | 100% |
| 1 | 96.2% | 96.5% | 97.1% | 98.1% |
| 2 | 90.9% | 91.8% | 93.1% | 95.3% |
| 3 | 83.3% | 84.8% | 87.1% | 91.1% |
| 4 | 71.4% | 73.7% | 77.3% | 83.8% |
| 5 | 50.0% | 52.9% | 57.8% | 67.7% |
| 6 | 0% | 0% | 0% | 0% |

## Favorite masks

A player who has every Common and every Rare can mark one of each as a favorite. While someone wears a Kaukau or a Ruru, the favorites turn up more often. The design is in [the little shop](superpowers/specs/2026-12-30-favorite-mask-design.md).

1. The rarity is drawn as always. The odds of a Rare or a Mythic don't change.
2. The mask is drawn as always, and Discovery then tries for a new one.
3. If the result is a duplicate and its rarity has a favorite, it becomes the favorite with this chance:

```
lift  = sum over worn Kaukau of (2/3 × level × power) + over worn Ruru of (1/4 × level × power)
share = min(0.8, (1 + lift) / n)            n = the masks of that rarity, 6 today
favorite_chance = lift > 0 ? (share − 1/n) / (1 − 1/n) : 0
```

`power` is 1 or ½, as for every mask. `share` is how much of a rarity is the favorite once the player owns all of it. The numbers are `FAVORITE_STEP` and `FAVORITE_SHARE_LIMIT` in `lib/constants.ts`.

- A new mask is never replaced. A mask found earlier in the same pack counts as owned.
- If nobody wears either mask, the favorites rest. If only one is worn, both favorites are still looked for.
- A rarity without a favorite is drawn as always, with the same random numbers in the same order.
- Vahi can't be a favorite.
- **A favorite at its highest level passes its protodermis on** when it's found again, to the player's mask of the same rarity with the lowest level, then the least protodermis, then in catalogue order. That can raise its level. What the favorite had saved up stays with it. It gets `essence_awarded` 0 and the card says "Its protodermis went to your Miru." (`passed_to`). If every mask of that rarity is at its highest level, nothing is passed on. It works in every pack that looks for favorites, even while nobody wears a Kaukau or a Ruru. A pack that's sent twice shows the same masks without that line.
- The browser gets the ids of the favorites and never a chance.

| Pack | Favorites? |
|---|---|
| Ordinary, and called forward by Vahi | Yes. A certain Rare or better stays certain. While [exploring](#exploring-a-region), only within the group the mask is in. |
| The crab's plain and better packs | Yes, and the better one still ends on a Rare or better |
| A region's pack | No. It promises a Rare its Toa doesn't have. |
| The starter pack | No |
| A pack already looked into with an Akaku | It keeps the masks it showed. Leaving it for a new one draws with the favorites of that moment. |

The favorite's share of its rarity. Without either mask it's 16.7%.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Kaukau, full power | 28% | 39% | 50% | 61% | 72% | | | | | |
| Kaukau, half power | 22% | 28% | 33% | 39% | 44% | | | | | |
| Ruru, full power | 21% | 25% | 29% | 33% | 38% | 42% | 46% | 50% | 54% | 58% |
| Ruru, half power | 19% | 21% | 23% | 25% | 27% | 29% | 31% | 33% | 35% | 38% |

They add up: a Kaukau at level 3 and a Ruru at level 5, both at full power, give 71%. The most is 80%.

Once the memory of the little shop has been seen, every screen tells of the Kaukau's and Ruru's power as "Favorite masks" instead of "Discovery": "+67% favorites" for a Kaukau at level 1, which is `FAVORITE_STEP × level × power`. In Your powers the total is `lift`, up to 380%, where the share reaches 80%. Discovery itself stays in the rules.

## Friend System

Friends are optional, and give no bonus of any kind.

- A code is 8 characters from `34679BCDFGHJKMNPQRTVWXYZ`, without vowels or anything that looks like something else. Capitals, spaces and the dash don't matter. It has nothing to do with the player's id. A changed code stops working at once, and friends stay friends.
- A name is up to 24 characters and can be changed at any time. Only friends and people with the code see it.
- Entering a code makes both players friends at once, up to 100 each (`FRIEND_LIMIT`).
- Removing ends it for both, and nobody is told. Whoever was removed can't add the other again, not even with a new code: it "doesn't work". Whoever removed them can.
- The first time a player has a friend, both get one of the crab's plain packs, once ever.
- **Sending a pack** needs an account and the scene of Naming day. Until that scene nothing on the page mentions it. A player can send the same friend one every 72 hours (`FRIEND_PACK_REST_HOURS`), and nobody can be sent more than 5 in 7 days by everyone together (`FRIEND_PACKS_PER_WEEK`). Both are counted from the saved packs, so removing and adding again doesn't get around them.
- **Receiving** needs nothing. It's a gift pack like the crab's plain ones: 2 masks, and it doesn't touch the timer, the stored packs or the pity counter. It never expires, and stays if the friendship ends.
- No player id is ever sent to a browser, as a guest's id is also their login.

## Timers & Pack Units (Invisible currency)

Each pack takes five units of 4,320 seconds by default. Divide the base time by `1 + company speed bonus`. Five full-power level 10 Mahiki give +200% speed, so the default six-hour pack takes two hours. Earning pauses at the storage limit. Pack speed leaves Vahi's 20-hour recharge unchanged.

## API Endpoints (REST style; server authoritative)

### Account

- `PATCH /api/me/eye-color` {color} -> saves one of the nine classic colors or `default` for the current player and returns `eye_color`
- `PATCH /api/me/exploring` {region} -> saves the region the player explores (`ta`, `ga`, `le`, `po`, `ko` or `onu`), or null for the whole island, and returns `exploring`. Every refusal is a 409 with a `code`: `CANT_EXPLORE` before the sixth alliance, `LOOK_WAITING` while a pack that was looked into waits, unless it's where they already are, and `BAD_REQUEST` for anything it doesn't know. Choosing the whole island leaves a saved region that this version doesn't know in place, as it already counts as the whole island here, so that region comes back once the game is updated. It takes the same lock as an open, so each pack is found wholly in one place.
- `GET /api/me` -> user payload + `eye_color` + company + scenes still to be shown + `chronicle` (written moments, newest first) + `gifts` (`waiting`, next one first, and how many were `opened`) + `appointed` (how the player became the Chronicler, or null) + `lessons` (the ones they haven't seen) + `friend_packs` (the same for packs from friends, oldest first) + `favorites` (`common` and `rare`, each an id or null, and null altogether until the memory of the little shop has been seen) + `exploration` (`region`, a key or null for the whole island, and null altogether until all six alliances are reached) + collection summary

### Packs

- `GET /api/packs/status` -> {pack_ready: bool, time_to_ready: seconds, fractional_units}
- `POST /api/packs/open` -> server validates eligibility, deducts units, runs draw algorithm, returns open_result with mask details, essence awarded, level changes, updated collection. Persists events.
  - With `can_look: true` it may answer `{look: {by, masks}}` instead, and nothing is opened. The page then sends the same `client_request_id` with `choice: {action: "keep" | "swap", mask_ids}`, where `mask_ids` are the ones it was shown. While exploring, each mask has `missing_color`: the region's color for its rarity if they have the mask but not in it, or null. It comes only from what they've found, so it's the same whether or not that color was promised.
  - If that pack isn't waiting anymore, it answers 409 with the code `LOOK_GONE`, and opens nothing.
  - Without `can_look`, a waiting pack is opened as if it was kept.
- `POST /api/packs/gift` {key} -> opens the gift pack of a moment such as `level:7:5`, and returns the same as `open`. A friend's pack has a key of its own, `friend:` and the pack's id. Asking again returns the same masks, so a lost answer can be asked for again. An error if the moment hasn't been reached or has no gift.

### Collection

- `GET /api/collection?filter=...` -> list of user_masks (paginated)
- `GET /api/mask/{mask_id}` -> mask details + user-specific data
- `POST /api/mask/{mask_id}/color` {color} -> sets the color shown in the collection
- `POST /api/favorites` {common?, rare?} -> marks a favorite of that rarity, or clears it with null, and returns both. A rarity that's left out stays as it is. An error if the memory hasn't been reached, or the mask isn't owned or of that rarity.
- `POST /api/mask/{mask_id}/equip` -> always 410, telling a page from before the company to reload

### Company and story

- `POST /api/company/{character}/wear` {mask_id, color?, confirm_pack_trim?} -> puts a mask on someone and returns the company. `mask_id: null` takes yours off. 409 if it would cost stored packs and `confirm_pack_trim` isn't set.
- `POST /api/company/sets/{place}` -> saves what everyone wears in one of the shrine's places, 0 to 2, over what was there. An error if the shrine hasn't been found.
- `POST /api/company/sets/{place}/wear` {confirm_pack_trim?} -> puts that set on everyone and returns the company. 409 as above if it would cost stored packs. What's saved comes with `GET /api/me` as `saved_sets`, null until the scene has been seen.
- `POST /api/story/sound` accepts `{ music: true, effects: true }` from the device and returns `{ awarded }`. Only the first request per player earns the gift.
- `POST /api/story/seen` {keys} -> marks scenes and lessons as shown

### Friends

All answer 401 without a player, and 404 or 409 with a `code` when something can't be done, never 400. Codes are shown with their dash.

- `GET /api/friends` -> `name`, `code`, `can_add` (whether they own a mask) and `friends`, newest first
- `POST /api/friends` {code} -> adds whoever the code or link belongs to, and returns `id` and `name`
- `PATCH /api/friends/me` {name} -> saves the player's name, and returns it with their code
- `POST /api/friends/code` -> a new code
- `DELETE /api/friends/{id}` -> removes a friend
- `POST /api/friends/{id}/pack` {client_request_id} -> sends a pack. Asking again with the same id sends nothing more.

### Telemetry / Events

- `POST /api/events` -> log custom events (client may emit pulls/openings for analytics)

### Admin (internal)

- `POST /api/admin/publish_generation` -> upload masks entries for a generation
- `POST /api/admin/set_rates` -> adjust rare/mythic rates (for A/B testing)

## Acceptance criteria / QA scenarios (must pass)

### Pack open

Given pack ready, `POST /api/packs/open` returns 2 mask objects, correctly persisted to user_masks, duplicate case yields essence amounts, level-ups computed and persisted.

### Rarity distribution

Over a large simulated sample, rarity frequencies match configured probabilities within statistical noise; pity guarantees Rare+ at least once in any 20-pack window.

### Equip

Equipping a mask updates effective buffs immediately (server-side), at full or half power by the rules in "Equip" above.

### Buffs affect draws

With an equipped PACK_LUCK mask (e.g., +1% effective), server alters probabilities accordingly and pack draws reflect increased rare+ incidence over samples.

### Discovery reroll

When Discovery buff present and duplicate drawn, reroll will attempt up to 3 times to find an unowned mask of same rarity before returning duplicate.

### Friends

Two players add each other with a code, and one sends the other a pack. A second one within 72 hours is refused, and so is a sixth to the same player within 7 days. No answer holds a player's id.

### No visible currency

No coin balance appears in UI; fractional pack units remain internal and not exposed.

### Assets

Collection UI displays correct asset per mask_id and color variant; pre-renders or sprite sheets load without layout shift.

## Non-functional requirements

- **Client:** React (or Next.js) front-end that is mobile responsive. Keep rendering lightweight; defer heavy loads.
- **Assets:** Serve sprites via CDN with caching. Use lazy loading on collection.
- **Server:** Node.js/Go/Python backend, stateless scaled processes, Postgres DB. All draw logic must be server-side for anti-cheat.
- **Latency:** Pack open response < 300ms typical; prewarm random seeds if needed.
- **Security:** Auth tokens, rate limits on pack open (prevent abuse), server validation of friend/buff state.
- **Observability:** Log events for opens, rare pulls, level-ups and friend contributions for analytics.

## Migration paths (future-proofing — minimal lift)

### Add visible currency later

Keep `pack_unit` internal model. When adding coins, expose a new wallet field and implement `POST /api/wallet/convert_units` that converts internal units to coins.

Make masks able to "sell" for pack units by implementing `POST /api/mask/{id}/sell` -> consumes mask copies and adds fractional units or coins.

### Add 3D mask viewer later

Asset model uses `mask_id`. When 3D ready, `mask_id` will point to `mask_id_glb`. Client chooses renderer based on presence of 3D asset:

- If `mask.glb` exists: use Three.js/Babylon.js view.
- Else if pre-renders present: use scrubbable frame-swap viewer.
- Else render 2D hero.

## Implementation plan & milestones (suggested)

### Data + API skeleton (2 weeks)

Implement DB schemas for masks, user_masks, packs, user_pack_progress, events. Implement authentication.

### Pack open + draw engine (2 weeks)

Server-side draw logic, pity, duplicate → essence, level logic. Expose packs/open endpoint; build basic pack UI.

### Collection UI & equip flow (1.5 weeks)

Collection grid, mask detail, equip actions, buff calculations applied to GET /api/me.

### Telemetry & QA + polish (1.5 weeks)

Acceptance tests, event logging, perform stats to verify rates.

### Soft launch build + instrumentation (1 week)

Release web MVP, gather metrics.

*(Adjust times for team size — these are sprint estimates for a small 2–3 engineer team.)*

## Open implementation choices to lock (decisions engineer/product should finalize quickly)

- Exact essence consumption semantics (cumulative vs consume-on-level). (Spec chooses consume-on-level.)
- Whether within-pack uniqueness is enforced. (MVP: allow duplicates across the two masks.)
- Pity threshold exact value (spec uses 20 packs).
- Buff stacking math: additive vs multiplicative. (Spec uses additive with global caps.)

## Example JSON payloads

### POST /api/packs/open response

```json
{
    "user_id": "uuid-123",
    "pack_id": "free_daily_v1",
    "masks": [
        {
            "mask_id": "1",
            "name": "Toa Mask 3",
            "rarity": "RARE",
            "color": "standard",
            "is_new": true,
            "essence_awarded": 0,
            "level_before": 0,
            "level_after": 0
        },
        {
            "mask_id": "1",
            "name": "Matoran Mask 1",
            "rarity": "COMMON",
            "color": "alt_blue",
            "is_new": false,
            "essence_awarded": 1,
            "level_before": 1,
            "level_after": 1
        }
    ],
    "pity_counter": 0,
    "next_pack_ready_in_seconds": 21600
}
```

## Testing checklist (dev & QA)

- Unit tests for draw engine covering buffs and pity.
- Integration tests: open 20 packs for a seed user -> confirm at least 1 rare+ by pity logic.
- Load test packs/open under concurrent use to ensure RNG & DB transactions safe (IDEMPOTENT semantics for pack opening).
- Visual regression for 2D assets, pre-renders and color variants.

## Final notes / design rationales (short)

- **2 masks per pack** given your rarity rates preserves dopamine without making mythics trivial. It brings mythic-per-pack to ≈1% (nearly double single-mask baseline).
- **No visible currency** keeps the core loop pure and lowers design surface; we still track fractional units internally to enable seamless currency later.
- **The company** is the reason to keep opening packs: every color can bring someone, and every mask in their color earns their trust.
- **Server-side draws** are non-negotiable for fairness and analytics.
- **3D-ready asset model** stops you from reworking catalog logic later — swap art, keep IDs.