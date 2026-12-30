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
- Middle: your company. You above your reflection, with **Change mask**, then six villages with their Toa and Turaga. A Toa or Turaga you haven't met is a shape in the mist. A village can also hold a companion, once you've met them: its row of heads scrolls sideways to show them.
- Under **Change mask**, **Your powers** opens a sheet with everything the company's masks give, added up to their limits: each total, who gives it, and how much of it is theirs (`lib/powers.ts`). It's only for reading. The button is there once someone you've met gives a power.
- Bottom nav: Home, Collection, Chronicle, Settings.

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
- White Matatu counts as light gray for Nuju, as no other Common is white.
- Powers add up, each to a limit: see "Buff scaling by level".
- A change that lowers pack storage costs only the packs in the room it takes away, and only after the player confirms.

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
- Two more packs come without an entry in the Chronicle: one for the first mask that reaches level 2, whichever it is, and one for having an account. A guest gets the second when they link one.
- Players who got this far before these packs existed get them too, on their next visit.
- It can't be looked into: that's for stored packs.
- Each opens once, and none expires. The crab shows them one at a time on Home, the one that has waited longest first.
- A region's pack is a gift from its Toa, and opens straight after the scene that calls you its ally. With several in a row, each scene is followed by its own pack, and closing that goes on to the next. One that was skipped or couldn't be opened waits with the crab, like any other. It doesn't count as a visit from the crab (`app/lib/crabPacks.ts`).
- A moment whose scene hasn't been shown yet isn't in the Chronicle, and nothing there names anyone the player hasn't met.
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
    | Naming day | You have opened 8 of the crab's packs. A region's pack doesn't count. |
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

- List friends (import/contact/search later, MVP minimal) showing their equipped Toa mask and one-line brag.
- See a small passive bonus icon when a friend is online.
- Friend interactions limited to "view" and "follow" (no trading in MVP).

## Core Data Model (DB tables / key fields)

Use relational DB (Postgres) or document store with equivalent fields.

### Tables / Collections

#### `users`

- `id` (UUID)
- `username`
- `email` (nullable)
- `created_at`
- `last_active_at`
- `settings` (json) — display options, variant toggles
- `friend_ids` (array of UUIDs) OR separate friends table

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

#### `story_entries`

- `id`
- `user_id`
- `key` (string) — such as `joined:tahu`; one row per player and key. Besides the moments, `ferry:asked` marks that Nokama's arrival ended without giving the title, `wore:pakari` that you have worn a Pakari from your collection, `lessons:begin` that the player gets lessons, and `lesson:packs` and the like that one was shown.
- `reached_at` — null if it was reached before the story was saved
- `seen_at` — null until its scene has been shown
- `gift_opened_at` — null until its gift pack is opened. Set once, in the same transaction that saves the masks.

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

**Color distribution executed after rarity determined:**
- P(standard_color) = 0.8
- P(each_alt_color) ≈ 0.04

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

### For 2 masks per pack

1. Draw mask1 using the distribution above.
2. Draw mask2 independently using same distribution.

(Independence is fine for MVP; later you can add no-exact-duplicate-within-pack rules.)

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

1. A look draws which masks are in the pack, saves them, and shows them to the player with their rarity, level and how many colors are left to find. The pack isn't spent, and its colors aren't drawn yet, so a look can't give them away.
2. The player keeps the pack, or swaps it for a new one with the normal odds, which can't be looked into.
3. Until then the same look comes back, whatever else happens: at most one waits per player.

Only the pack that's opened counts toward pity. The starter pack never gets a look.

#### Example buff application (implementation detail)

Compute `total_pack_luck_bonus` for user (what the whole company wears, each mask at full or half power, + friend contributions). This is an additive percentage applied to rare+ mass probability:

```
rare_plus_base = 0.055 (rare + mythic combined)
rare_plus_new = rare_plus_base * (1 + total_pack_luck_bonus)
```

Redistribute rarity probabilities proportionally:

Let `scale = rare_plus_new / rare_plus_base`

- P(RARE) = base_RARE * scale 
- P(MYTHIC) = base_MYTHIC * scale (or increase mythic slightly more if you want)
- P(COMMON) = 1 - (P(RARE)+P(MYTHIC))

Ensure probabilities remain in [0,1] and do clamping with a cap (e.g., cannot reduce RARE+ below 0.0001).

*(Engineer note: exact math can vary; keep it normalized and deterministic server-side.)*

## Duplicate → Protodermis → Leveling (rules & formulas)

### Protodermis from pulls

When a mask is pulled and user already owns at least one copy:

```
essence_awarded = 100
```

Add `essence_awarded` to `user_masks.essence` (protodermis pool).

A favorite at its highest level is the exception: it passes this on, see [Favorite masks](#favorite-masks).

### Level Up formula

```
RequiredProtodermisToLevelUp(current_level, rarity) = base_by_rarity * current_level
```

**base:**
- For all rarities = 500

**Examples:**
- COMMON Level 1→2: 500 × 1 = 500 protodermis
- COMMON Level 2→3: 500 × 2 = 1000 protodermis
- COMMON Level 3→4: 500 × 3 = 1500 protodermis
- RARE Level 1→2: 500 × 1 = 500 protodermis (≈5 duplicates)
- MYTHIC Level 1→2: 500 × 1 = 500 protodermis (≈4 duplicates)

Implementation: Store current_level and check if protodermis (essence field) >= base * current_level, then deduct and increment level. Repeat until not enough protodermis or max_level reached.

### max_level

- COMMON: 10
- RARE: 5
- MYTHIC: 3 (can be adjusted; mythic leveling intentionally hard)

### On level up

- Deduct the required protodermis (or keep cumulative semantics — choose one). MVP: consume protodermis when leveling (reduces runaway).
- Recompute `user_masks.level` and persist.

### Buff scaling by level

Each mask defines `buff_type` and `buff_base_value` (per-level multiplier).

**Effective buff value:**
- At full power: `effective = buff_base_value * level`
- Otherwise: `effective = 0.5 * buff_base_value * level`
- Pack storage works the same, added up over all masks and then rounded down.

**Example buff base values:**
- PACK_LUCK: COMMON base=0.1% (0.001), RARE base=0.25% (0.0025), MYTHIC base=1% (0.01)

So a RARE mask at level 4 gives 0.0025 * 4 = 0.01 = +1% pack luck.

**Limits, for all masks together:** rare odds +20%, pack timer speed +60%, duplicate rerolls 50%, new color odds +150%, protodermis +100%, storage +10 packs, X-ray 50% of packs, 3 uses of time.

*(Engineer: store `buff_base_value` in masks for direct calculation.)*

## Discovery logic (favor new masks)

After a mask is drawn by rarity, do a "discovery check": if the player doesn't own it, it's new, and it's kept. Discovery never rerolls a new mask. If they own it, it's a duplicate, in any color: colors are drawn later, and Discovery doesn't change their odds. A mask found earlier in the same pack counts as owned.

If the user has Discovery buffs, then with some probability you can attempt to re-roll duplicates into new mask draws of the same rarity pool:

```
probability_of_reroll = min(DiscoveryBonus, 0.5) — cap at 50% chance to reroll a duplicate.
```

If reroll triggers, sample again from the same rarity, without the duplicate just drawn, but prefer masks user does not own. Stop at the first new mask, or when a reroll doesn't trigger.

**Implementation note:** discovery rerolls must eventually stop after X attempts to avoid infinite loops (MVP limit 3 attempts).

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
| Ordinary, and called forward by Vahi | Yes. A certain Rare or better stays certain. |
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

## Friend System (MVP)

Friends are optional. Minimal integration:

- `friends` table / `user.friend_ids`.
- Each friend who is "nearby/online" or in friend list contributes a small passive buff if they have an equipped mask with `buff_type == PACK_LUCK` or similar.
- **friend_buff_per_friend example:** +0.25% pack luck (0.0025) per friend with such equipped mask.
- **Cap:** count up to 5 friends to apply buff (max friend buff e.g., +1.25%).
- **Visual:** show friend badge with their equipped Toa mask and small buff icon.
- Friend effects only additive and small; allow toggles to disable friend buffs in settings.

## Timers & Pack Units (Invisible currency)

**Default:** 1 free pack every 6 hours (21600 seconds). Implement as:

- `user_pack_progress.fractional_units` & `pack_unit_rate_seconds` (e.g., 4320 seconds per pack unit * 5 units = 1 pack if modeled as units).

**Simpler MVP:** store `last_pack_claim_ts`. When a user claims, set `last_pack_claim_ts = now` and compute `next_eligible_time = last_pack_claim_ts + 6h` (modified by TimerSpeed buffs).

But to support fractional/invisible units (for future currency), use the `fractional_units` approach where:
- `pack_unit_tick`: the system grants 1 unit per `pack_unit_seconds` (e.g., base 21600/5 = 4320s per unit if a pack = 5 units). Store fractional progress to allow masks to speed timer by % (reduce seconds per unit).

**MVP implement:** single visible free pack + hidden fractional units to allow buffs like "+20% timer speed".

*(Engineer: pick one — visible simplicity or fractional; I recommend fractional internally but present a single timer to user.)*

## API Endpoints (REST style; server authoritative)

### Account

- `GET /api/me` -> user payload + company + scenes still to be shown + `chronicle` (written moments, newest first) + `gifts` (`waiting`, next one first, and how many were `opened`) + `appointed` (how the player became the Chronicler, or null) + `lessons` (the ones they haven't seen) + `favorites` (`common` and `rare`, each an id or null, and null altogether until the memory of the little shop has been seen) + collection summary

### Packs

- `GET /api/packs/status` -> {pack_ready: bool, time_to_ready: seconds, fractional_units}
- `POST /api/packs/open` -> server validates eligibility, deducts units, runs draw algorithm, returns open_result with mask details, essence awarded, level changes, updated collection. Persists events.
  - With `can_look: true` it may answer `{look: {by, masks}}` instead, and nothing is opened. The page then sends the same `client_request_id` with `choice: {action: "keep" | "swap", mask_ids}`, where `mask_ids` are the ones it was shown.
  - If that pack isn't waiting anymore, it answers 409 with the code `LOOK_GONE`, and opens nothing.
  - Without `can_look`, a waiting pack is opened as if it was kept.
- `POST /api/packs/gift` {key} -> opens the gift pack of a moment such as `level:7:5`, and returns the same as `open`. Asking again returns the same masks, so a lost answer can be asked for again. An error if the moment hasn't been reached or has no gift.

### Collection

- `GET /api/collection?filter=...` -> list of user_masks (paginated)
- `GET /api/mask/{mask_id}` -> mask details + user-specific data
- `POST /api/mask/{mask_id}/color` {color} -> sets the color shown in the collection
- `POST /api/favorites` {common?, rare?} -> marks a favorite of that rarity, or clears it with null, and returns both. A rarity that's left out stays as it is. An error if the memory hasn't been reached, or the mask isn't owned or of that rarity.
- `POST /api/mask/{mask_id}/equip` -> always 410, telling a page from before the company to reload

### Company and story

- `POST /api/company/{character}/wear` {mask_id, color?, confirm_pack_trim?} -> puts a mask on someone and returns the company. `mask_id: null` takes yours off. 409 if it would cost stored packs and `confirm_pack_trim` isn't set.
- `POST /api/story/seen` {keys} -> marks scenes and lessons as shown

### Friends

- `GET /api/friends` -> list
- `POST /api/friends/invite` -> invite flow
- `GET /api/friends/{id}` -> friend detail + equipped mask preview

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

### Friend buff

Adding friends results in small passive buff capped at 5 friends; buff persists across sessions and is visible in user's stat summary.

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

### Friend list + passive buff (1 week)

Basic friend add/view; friend buff aggregation.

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