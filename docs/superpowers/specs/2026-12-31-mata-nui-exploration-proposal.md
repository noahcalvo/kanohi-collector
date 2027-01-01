# Exploring Mata Nui

**Noah approved this direction on 31 December 2026, with two decisions: no Common-to-Rare promotion, and up to 800 Protodermis for the completed local pair.** Where the text below still offers promotion or a 400 cap, these decisions win. The island illustration and every player-facing word still need approval, apart from W10 and W11 in [the plan](../plans/2026-12-31-mata-nui-exploration.md), approved the same day.

**On 1 January 2027 Noah chose the art and words,** and decided against the small scenes to linger over in each region. The [plan](../plans/2026-12-31-mata-nui-exploration.md) has the choices.

Design proposal for review, 31 December 2026. Based on `origin/main` at `c933f0e`. The rolls and payout limits have since been built, without promotion, and no screen offers exploration yet.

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

**A successful regional search guarantees the missing local color.** If a duplicate switches to a missing mask, it arrives in the region’s color. A mask drawn directly still rolls for color, even if its local color is missing. Huna improves those ordinary rolls.

Use these rules only for stored packs and packs called forward by Vahi while visiting a region. The whole island, starter and every gift keep their existing rules and random sequences. While exploring, ordinary Commons and Rares come only in Gray or their local color. Hidden finds and gold Vahi keep their exceptions. Going back to the whole island restores other colors immediately.

### 1. Select the rarity

Roll the current rarity odds and pity. Then take exactly one path per slot. A missing local mask means a particular mask type that has never been found in this region's color, even if it is owned in other colors.

| Local collection at selection | Common rolled | Rare rolled |
| --- | --- | --- |
| Both sides incomplete | Search local Commons | Search local Rares |
| All Commons, missing Rares | One small chance to target a missing Rare. Otherwise repeat a Common | Search local Rares |
| Missing Commons, all Rares | Search local Commons | Repeat a Rare |
| All twelve found | Repeat a Common | Repeat a Rare |

- **Only a completed Common side enables promotion.** Try once per Common at half the current per-slot Rare probability, from 2.5% to 5% with Rarity odds. For testing, treat a successful promotion as a search that guarantees a missing Rare in the local color. A miss stays Common. A failed same-rarity search never promotes. A promoted Rare resets pity when opened.
- **Never promote to Mythic or demote a Rare.** A natural Vahi stays gold. Neither a missing Vahi nor a hidden color opens a new branch. Once both sides are complete, all rarity odds return to normal.
- A literal 50% Common upgrade takes the base Rare rate from 5% to 52.25% per slot. That would make an unfinished region an unusually strong place to level Rares. Half the normal Rare chance instead gives 7.3625% overall. Before pity, the chance of at least one Rare or Mythic in a pack rises from 10.7% to 15.1%, versus 77.7% with the literal upgrade.

### 2. Select the mask

Keep the current preference for unowned mask types and Discovery rerolls while a type of that rarity remains unseen. A globally new type is always safe. For a promoted slot, start directly in the missing Rare group and preserve that same preference within the group.

For a normal slot of an incomplete rarity, first sample the type without Favorites. If it lacks the regional color, keep the draw in the missing group. If it has that color, make one attempt to switch to the missing group. Success selects among the missing types with the usual ownership weights, with no second Discovery reroll. Failure keeps the repeat group. If the whole rarity is complete, skip this attempt entirely. Never run the search recursively.

**The regional search chance is fixed at 50%.** Discovery never changes it. Once the player knows all six mask types of a rarity in any colors, Discovery does nothing for that rarity unless a favorite is marked. A favorite Common has no effect on Rares, and vice versa.

**Favorites break ties.** After the group is settled, use the [existing favorite calculation](../../../lib/favorites.ts) once with the number of eligible types in that group. Only apply it if the favorite belongs to the group and there are at least two choices. A lone candidate wins automatically. No wearer means no extra weighting.

For example, suppose you own all six Rare types and only blue Miru is missing in Ga-Wahi. A Kaukau you already have in blue has a 50% chance to switch to **blue Miru**. If the search fails, the repeat group wins and the usual color roll applies. A favorite Kaukau can win among the repeats, but cannot replace a successful find. With all six blue Rares owned, Kaukau can again reach its usual 80% share among all six.

### 3. Resolve color at opening

Keep Vahi gold. For a successful regional search, award the selected local color directly. Skip Gray, Huna and hidden-color checks on that slot. This follows the existing fixed-color alliance gift rule. On ordinary slots, keep the usual eligible hidden-color check first. A successful hidden find wins. Guaranteed slots give fewer opportunities for hidden finds, so check companion timing in playtests. Keep those finds private.

On any remaining slot, including a direct draw, failed search or repeat after a rarity is complete, use one roll. With C equal to the company Color variants bonus expressed as a fraction, the local chance is **50% × (1 + C / 1.5)**. Gray gets the rest.

| Color variants | Local color | Standard Gray |
| ---: | ---: | ---: |
| +0% | 50% | 50% |
| +50% | 66.7% | 33.3% |
| +100% | 83.3% | 16.7% |
| +150% | 100% | 0% |

A direct multiplier of 1 + C would reach certainty at +100%, leaving the last 50 points idle. The proposed curve uses the entire current range. Apply it whether either color is new or both are repeats. Standard Gray can still be found on the whole island after all ordinary variants of that mask have been collected, even at maximum Huna. Light gray and dark gray remain regional colors.

**Direct draw example** — a naturally drawn Miru has a 50% chance to be blue without Huna, rising to 100% at maximum Huna. A Miru found through a successful regional search is always blue in Ga-Wahi.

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
| Same-rarity search only | 14 | 40 |
| Same-rarity search and 2.5% Common promotion | 7 | 22 |
| Same-rarity search and flat 50% Common promotion | 1 | 2 |

A natural Rare gives the last blue Miru with probability 1/6 × 1/2 for a direct Miru plus 5/6 × 1/2 for a successful search, totaling 1/2. A promoted Common always succeeds under the proposed promotion rule. For promotion chance u, a normal slot misses with probability m = 1 − 0.05 × 1/2 − 0.945 × u. A pack advances pity with probability q = (0.945 × (1 − u))². For counters 0–19, move q of the remaining probability to the next counter and m² − q back to zero. At counter 20 return (1 − 10/11 × 1/2) × m to zero. The rest finishes. Repeated slots can target the same mask.

This is already a substantial acceleration without promotion. Compare no promotion against the scaled version before deciding. If regions finish too quickly, remove promotion first. Keep the simple same-rarity search and color interaction.

## Feasibility and work order

**Moderate scope.** Alliance progress, paired colors, ownership, favorite transfers and saved draws already exist. The illustration and an accessible small-screen map are the largest new presentation work. The main technical risk is changing what a pack means between an X-ray look and its opening.

1. **Validate the pacing first.** In an isolated simulation compare current play and the proposed search with and without promotion using the same starting collections. Include fresh players and veterans, no powers and strong companies, fixed and changing favorites, gifts, Vahi and X-ray. Record the day of the sixth alliance, how many Common sides are already complete, packs to the first and sixth finished villages, time to full power and Golden Mask milestones, hidden finds and levels. Older [Chronicle estimates](2026-12-28-toa-turaga-chronicle-design.md) predate changes to powers and Favorites. Treat them as historical.
2. **Specify server rules and test them.** Derive access from [alliances](../../../lib/story/milestones.ts) and completion from [wearable masks](../../../lib/company/rules.ts). Reuse the existing color mapping, without passing alliance gift rules to `pickMasks`. Apply the identity rules in [pickMasks and the color and reward rules in openMasks](../../../lib/draw.ts) in the two eligible [pack flows](../../../lib/engine.ts). Preserve the current behavior outside exploration. The ordinary weight formula in draw.ts supersedes the older 80% Gray example in the spec’s data model.
3. **Save the destination and pending search guarantees.** Use one nullable stable region key per player, validated on the server. Under the existing pack lock, prevent switches during X-ray, including from another tab. Choose both identities from the same regional collection snapshot, keeping the usual within-pack checks for new types. Both slots can target the same missing mask. Store a server-only guarantee flag per slot alongside the waiting mask IDs. Existing looks default to ordinary slots. X-ray shows identities and rarities only. On keep, honor each promised color even if a gift or earlier slot has since supplied it. On swap, discard both IDs and flags and select afresh. Snapshot completion for the pair bonus before opening either slot, then award sequentially. Replay saved results on retries. Follow the [player data rules](../../features/player-data.md) and use a throwaway database for tests.
4. **Build and playtest the map after review.** Start with the Home entry, a static six-region illustration and accessible labels. Test whether players can predict a Ga-Wahi find, explain a Gray result, identify their active favorite and return to normal draws. Check whether visits with only Commons still feel connected to the destination. Add regional details before adding any new resource or timer. Update the rules, UI and feature summaries alongside implementation.

Test the five-to-six alliance boundary, old saves, both regional grays, legacy Gray, Huna at zero and cap, two copies in one pack, all gifts, pending looks, simultaneous switches, retries, Vahi, secret variants, the completion pack, capped gains and transfer to a different mask. Verify that leaving exploration restores ordinary odds immediately and that no inventory or storage changes on travel.

Test a single Rare draw with all six Rare types known, blue Miru missing and no favorite Rare. With the same random seed, zero and maximum Discovery must give identical results. Repeat with only a Common favorite marked, and with all six local Rares complete. Verify that a successful search always gives the local color even at zero Huna and after keeping an X-ray look. A direct draw of the same mask must still be able to give Gray.

### Decisions for review

- Test the proposed guaranteed-color Common upgrade against no promotion. The 50% same-rarity search already guarantees the local color on success.
- Use Favorites within the winning group.
- The +100 belongs in the base. Confirm whether to allow up to 800 for the completed local pair.
- Approve the island illustration and any player-facing words separately. No new narrative is assumed.
