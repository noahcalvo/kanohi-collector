# Exploring Mata Nui

Design proposal for review, 31 December 2026. Based on `origin/main` at `c933f0e`. The proposed rolls and payout limits have not been implemented.

## The experience

**Once every village knows you, you get to choose where to go.** The most satisfying part of this idea is being able to help a particular friend. When Gali can wear five masks and the blue Miru has never turned up, the player can finally do something about it.

Keep the sixth alliance as the unlock. Focus exploration on the village's two colors and Gray. Give a finished village a permanent change on the island and a distinct reason to visit again.

The risk is that players visit once, set a color filter and forget the island. With base odds and no pity due, about 89% of packs contain two Commons. Someone who already has all six local Commons should still be glad they chose this place. Give each region a small scene to linger over even with no packs ready. For example, in Ga-Wahi a tap on the water sends ripples past the reflection of the mask Gali wears. Keep that interaction purely for pleasure, with nothing to claim.

### The first visit

1. Earn all six existing `ally:*` moments. Each requires the Toa and Turaga of that region to have joined. No full power, hidden companion, account or opened gift is required. Let the sixth alliance scene and its gift flow finish undisturbed. Show the island on the next clear Home screen once all six alliance scenes have been seen. Existing players qualify from their saved progress.
2. A small island near the village rows opens a full-height map sheet. Keep the pack central on Home. Give the map its own new illustration. The [existing island](../../../public/story/island.png) is a tiny story pictogram that can serve as the entry button.
3. Touching a region brings its Toa and Turaga into view wearing the player's choices. Show the two color swatches, their names and what exploring will do. A short row of masks already found in those colors lets players recognize what they are working toward. No empty spaces, percentages, undiscovered names or progress bars.
4. Confirm a region or return to the whole island. Browsing changes nothing. One selection persists across visits and devices. Switching is free, with no journey timer. Keep the destination visible next to the pack, with a small local detail such as reeds moving by the water in Ga-Wahi. No extra prompt before each pack.
5. As each of the two residents gains their sixth wearable mask, add a lasting detail to that part of the map. When both have all six, show the village fully lit. Even the last village changes the picture. The map reflects finds from every source, including old saves. No new story scene is needed.

Make each destination reachable through a labeled list as well as the illustration. Support keyboard focus, selected state, a still image for reduced motion and a label independent of color. Keep map navigation silent. The sixth alliance and the pack already have sound. No new music or effects.

## What counts

Each village has **twelve** finds, six different Commons in the Turaga's color and six different Rares in the Toa's color. Use both residents' existing `favor` counts. A Toa reaches full power at four, so full power alone is too early. Counts depend on ownership, never on who wears a mask or which color is displayed.

| Region | Common | Rare | Suggested bonus pair on return |
| --- | --- | --- | --- |
| Ta-Wahi | Orange | Red | Huna and Hau |
| Ga-Wahi | Periwinkle | Blue | Rau and Kaukau |
| Le-Wahi | Lime | Green | Mahiki and Miru |
| Po-Wahi | Tan | Brown | Komau and Kakama |
| Ko-Wahi | Light gray | White | Matatu and Akaku |
| Onu-Wahi | Dark gray | Black | Ruru and Pakari |

Standard Gray is distinct from light gray and dark gray. It belongs to no region. Vahi and hidden companion variants never count. Keep the existing Chronicle milestones for six colors of a single mask separate from these twelve finds. Finding all six Rares in a region already records a hidden Golden Mask moment. Check its timing during playtesting and keep that moment private.

## Exploration rules for review

Noah favors adding 100 to the base Protodermis of the completed region's two original masks before the company multiplier. The following odds, cap interpretation and priority order are proposed for playtesting.

**Find a mask, then find its color.** The first 50% roll can change which mask appears. The second determines whether it comes in the local color or Gray. A successful search can still bring a gray mask. This preserves the value of Huna and lets X-ray show the final mask without revealing its color.

Use these rules only for stored packs and packs called forward by Vahi while visiting a region. The whole island, starter and every gift keep their existing rules and random sequences. While exploring, ordinary Commons and Rares come only in Gray or their local color. Hidden finds and gold Vahi keep their exceptions. Going back to the whole island restores other colors immediately.

### 1. Select the rarity

Roll the current rarity odds and pity. Then take exactly one path per slot. A missing local mask means a particular mask type that has never been found in this region's color, even if it is owned in other colors.

| Local collection at selection | Common rolled | Rare rolled |
| --- | --- | --- |
| Both sides incomplete | Search local Commons | Search local Rares |
| All Commons, missing Rares | One small chance to target a missing Rare. Otherwise repeat a Common | Search local Rares |
| Missing Commons, all Rares | Search local Commons | Repeat a Rare |
| All twelve found | Repeat a Common | Repeat a Rare |

- **Only a completed Common side enables promotion.** Try once per Common at half the current per-slot Rare probability, from 2.5% to 5% with Rarity odds. Success picks from the missing local Rares, then rolls color as usual. A miss stays Common. A failed same-rarity search never promotes. A promoted Rare resets pity when opened, even if gray.
- **Never promote to Mythic or demote a Rare.** A natural Vahi stays gold. Neither a missing Vahi nor a hidden color opens a new branch. Once both sides are complete, all rarity odds return to normal.
- A literal 50% Common upgrade takes the base Rare rate from 5% to 52.25% per slot. That would make an unfinished region an unusually strong place to level Rares. Half the normal Rare chance instead gives 7.3625% overall. Before pity, the chance of at least one Rare or Mythic in a pack rises from 10.7% to 15.1%, versus 77.7% with the literal upgrade.

### 2. Select the mask

Keep the current preference for unowned mask types and Discovery rerolls while a type of that rarity remains unseen. A globally new type is always safe. For a promoted slot, start directly in the missing Rare group and preserve that same preference within the group.

For a normal slot of an incomplete rarity, first sample the type without Favorites. If it lacks the regional color, keep the draw in the missing group. If it has that color, make one attempt to switch to the missing group. Success selects among the missing types with the usual ownership weights, with no second Discovery reroll. Failure keeps the repeat group. If the whole rarity is complete, skip this attempt entirely. Never run the search recursively.

| Situation in this rarity | Chance to switch from owned to missing | Where the power goes |
| --- | ---: | --- |
| Some mask types still unseen globally | 50% | Existing Discovery protects new types |
| All types known, no favorite selected here | 50% × (1 + Discovery), up to 75% | Kaukau and Ruru help find a missing local type |
| Favorite selected here | 50% | Kaukau and Ruru favor that mask within the winning group |

**Favorites break ties.** After the group is settled, use the [existing favorite calculation](../../../lib/favorites.ts) once with the number of eligible types in that group. Only apply it if the favorite belongs to the group and there are at least two choices. A lone candidate wins automatically. Use the underlying Discovery bonus capped at 50% for the second row, never the larger Favorite lift. No wearer means no extra weighting. Show which effect applies for each rarity in the map details, since the current powers sheet changes its label globally after the shop.

For example, with five blue Rares and only blue Miru missing, the first pick is Miru one time in six. Half the other five picks switch to Miru. The result is a 7/12 chance of Miru on a natural Rare before color. If blue Kaukau is the favorite, it can win among the other five on a repeat. It cannot steal Miru's successful search. With all six blue Rares owned, Kaukau can again reach its usual 80% share among all six. The design intentionally gives Favorites less control over the whole rarity while it is incomplete.

### 3. Roll color at opening

Keep Vahi gold. For the selected mask, make the usual eligible hidden-color check first, with no extra attempts or change to its probability. A successful hidden find wins. Changing mask frequency can change how often a player gets this check. Keep its existence private.

Otherwise use one roll. With C equal to the company Color variants bonus expressed as a fraction, the local chance is **50% × (1 + C / 1.5)**. Gray gets the rest. This replaces the ordinary color weights and the first draft's repeat-Gray conversion while exploring. Do not apply Huna twice.

| Color variants | Local color | Standard Gray |
| ---: | ---: | ---: |
| +0% | 50% | 50% |
| +50% | 66.7% | 33.3% |
| +100% | 83.3% | 16.7% |
| +150% | 100% | 0% |

A direct multiplier of 1 + C would reach certainty at +100%, leaving the last 50 points idle. The proposed curve uses the entire current range. Apply it whether either color is new or both are repeats. Standard Gray can still be found on the whole island after all ordinary variants of that mask have been collected, even at maximum Huna. Light gray and dark gray remain regional colors.

**Example of the two rolls** — starting from a locally owned type with another type missing, the base chance of switching and actually finding the missing color is 50% × 50% = 25%, absent hidden finds. At maximum Discovery without a favorite and maximum Huna, it is 75%. When the initial type already lacks its local color, only the color roll is needed. A literal 50% guaranteed new color on switching would bypass Huna on the most important pulls.

### 4. Award Protodermis

A completed village adds **100 base Protodermis** to duplicates of its two original masks in any color while visiting. For example, Ga-Wahi helps Rau and Kaukau. The bonus applies from the next eligible pack after completion, to both slots if appropriate. Other villages do not stack.

Use zero for a first copy. For a duplicate, start with 200 for an eligible local mask or 100 otherwise. Multiply by 1 + the company bonus, capped at +300%, and round once. A new color on an owned type is a duplicate. A max-level favorite passes the resulting amount on once under existing rules. The receiving mask never adds its own regional bonus.

| Company bonus | Ordinary duplicate | Local pair with 4× multiplier cap | If a hard 400 cap is retained |
| ---: | ---: | ---: | ---: |
| +0% | 100 | 200 | 200 |
| +50% | 150 | 300 | 300 |
| +100% | 200 | 400 | 400 |
| +200% | 300 | 600 | 400 |
| +300% | 400 | 800 | 400 |

**Recommendation for testing** — keep the existing 4× company multiplier limit and allow the local pair to reach 800. This raises the current effective ceiling of 400 for those two masks only. A hard 400 cap removes the entire local benefit for a fully buffed player. A Rare needs 3,000 Protodermis from level one to five, so the extreme case takes four duplicates instead of eight. Test a capped company with both local masks favorited, especially transfers from max-level favorites. The 800 ceiling needs Noah's approval.

## Pacing check

One blue Rare remains. All types and local Commons are owned. No powers, gifts, X-ray swaps or eligible hidden colors. Start from zero pity. These are calculated estimates for the last find, not a whole-game simulation.

| Rule | Median ordinary packs | 90% finish by |
| --- | ---: | ---: |
| Current game, target has Gray and all five other colors | 151 | 498 |
| Same-rarity search only | 22 | 69 |
| Same-rarity search and 2.5% Common promotion | 13 | 42 |
| Same-rarity search and flat 50% Common promotion | 2 | 4 |

At base odds a natural Rare succeeds with probability 7/12 × 1/2. A promoted Common succeeds with probability 1/2. For promotion chance u, a normal slot misses with probability m = 1 − 0.05 × 7/24 − 0.945 × u/2. A pack advances pity with probability q = (0.945 × (1 − u))². For counters 0–19, move q of the remaining probability to the next counter and m² − q back to zero. At counter 20 return (1 − 10/11 × 7/24) × m to zero. The rest finishes. Repeated slots can target the same mask.

This is already a substantial acceleration without promotion. Compare no promotion against the scaled version before deciding. If regions finish too quickly, remove promotion first. Keep the simple same-rarity search and color interaction.

## Feasibility and work order

**Moderate scope.** Alliance progress, paired colors, ownership, favorite transfers and saved draws already exist. The illustration and an accessible small-screen map are the largest new presentation work. The main technical risk is changing what a pack means between an X-ray look and its opening.

1. **Validate the pacing first.** In an isolated simulation compare current play and the proposed search with and without promotion using the same starting collections. Include fresh players and veterans, no powers and strong companies, fixed and changing favorites, gifts, Vahi and X-ray. Record the day of the sixth alliance, how many Common sides are already complete, packs to the first and sixth finished villages, time to full power and Golden Mask milestones, hidden finds and levels. Older [Chronicle estimates](2026-12-28-toa-turaga-chronicle-design.md) predate changes to powers and Favorites. Treat them as historical.
2. **Specify server rules and test them.** Derive access from [alliances](../../../lib/story/milestones.ts) and completion from [wearable masks](../../../lib/company/rules.ts). Reuse the existing color mapping, without passing alliance gift rules to `pickMasks`. Apply the identity rules in [pickMasks and the color and reward rules in openMasks](../../../lib/draw.ts) in the two eligible [pack flows](../../../lib/engine.ts). Preserve the current behavior outside exploration. The ordinary weight formula in draw.ts supersedes the older 80% Gray example in the spec’s data model.
3. **Save only the destination.** Use one nullable stable region key per player, validated on the server. No progress counters, travel ledger or backfill. Use the existing pack lock for switches and opens. Prevent switches while an X-ray choice is pending, including from a second tab. Leave the existing look intact. Resolve keep or swap first. Use the same regional collection snapshot for both identities at selection. Both can target the same missing mask. Keep the usual within-pack checks for new types. X-ray shows the final identities and rarities, including promotions. Keeping never reselects them even if a gift has since supplied a missing color. Swapping runs fresh selection. At opening, snapshot completion for the pair bonus before either slot, then resolve colors, hidden eligibility and duplicate awards sequentially. Persist results and replay them on retries regardless of later travel. Follow the [player data rules](../../features/player-data.md) and use a throwaway database for tests.
4. **Build and playtest the map after review.** Start with the Home entry, a static six-region illustration and accessible labels. Test whether players can predict a Ga-Wahi find, explain a Gray result, identify their active favorite and return to normal draws. Check whether visits with only Commons still feel connected to the destination. Add regional details before adding any new resource or timer. Update the rules, UI and feature summaries alongside implementation.

Test the five-to-six alliance boundary, old saves, both regional grays, legacy Gray, Huna at zero and cap, two copies in one pack, all gifts, pending looks, simultaneous switches, retries, Vahi, secret variants, the completion pack, capped gains and transfer to a different mask. Verify that leaving exploration restores ordinary odds immediately and that no inventory or storage changes on travel.

### Decisions for review

- Treat the 50% search as a chance to target the missing mask, with color rolled separately. Test the scaled Common upgrade against no promotion.
- Use Favorites within the winning group. With no favorite of that rarity, use Discovery for regional searches once all types of that rarity are known.
- The +100 belongs in the base. Confirm whether to allow up to 800 for the completed local pair.
- Approve the island illustration and any player-facing words separately. No new narrative is assumed.
