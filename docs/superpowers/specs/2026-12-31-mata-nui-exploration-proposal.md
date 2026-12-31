# Exploring Mata Nui

Design proposal for review, 31 December 2026. Based on `origin/main` at `c933f0e`. No story, art, tuning or implementation has been approved.

## The experience

**Once every village knows you, you get to choose where to go.** The most satisfying part of this idea is being able to help a particular friend. When Gali can wear five masks and the blue Miru has never turned up, the player can finally do something about it.

Keep the sixth alliance as the unlock. Let exploration direct new colors wherever possible. Keep ordinary finds when the chosen region has nothing to give that particular mask. Give a finished village a permanent change on the island and a small, distinct reason to visit again.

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

## Three ways to explore

| Approach | What happens | Trade-off |
| --- | --- | --- |
| **Prioritize missing local colors** | Direct ordinary variant rolls to the local color if needed. Give repeat Gray a second chance. Otherwise keep ordinary draws. | A reason to travel, with surprises and useful powers. The player needs to understand why other colors can still appear. |
| Strict local colors | Every eligible Common or Rare comes in the local color, even when owned. | Clearest promise. Blocks first Gray, makes Huna irrelevant and turns most Commons into predictable repeats while waiting for Rares. Even X-ray effectively tells the color. |
| Weight the local color more heavily | Multiply only the missing local color's weight, for example by three. | Least disruptive. A specific destination can still go many visits without an identifiable effect, especially when the mask's original color is missing. |

**Recommendation** — keep the first option. If the strict version is preferred, at least release each rarity to ordinary draws when all six of that rarity are complete and preserve first Gray and hidden finds. Never borrow the alliance gift's guaranteed missing Rare for ordinary packs.

### Proposed draw order

Apply exploration to stored packs and packs called forward by Vahi. All gifts, including friend, crab and alliance packs, keep their rules. The starter is unchanged. An unset destination must leave the random sequence untouched.

1. Roll rarity, pity and mask identity as today. Discovery still searches for unowned mask types. Favorite masks still replace eligible duplicates. Do not reroll the identity to seek a missing regional color. X-ray still sees identities only.
2. Keep Vahi gold. Let the current hidden-color check happen at its usual odds in any region, with its existing story conditions. A success wins. Never explain a hidden exception before it is found.
3. Roll the ordinary color with the current Huna bonus and original-color weights. If this mask already has the local color, keep that roll. Otherwise, redirect a nonstandard color to the missing local color.
4. Keep a first standard Gray. If Gray is already owned and the local color is missing, turn that repeat Gray into the local color half the time. Count legacy Gray as owned. Huna reduces Gray before this step, so it still helps. At its cap a missing regional color wins every ordinary roll for that mask.
5. Resolve colors in order against the updated collection. A second copy in the same pack can find something else. Keep the current duplicate rule, including Protodermis on new colors of known masks.

For example, while exploring Ga-Wahi a Miru missing blue turns a green roll into blue. Its first Gray stays Gray. Once it has blue, a later Miru can bring another missing color normally. A fully collected Common side never gets stuck waiting for the Rare side.

## How long the last color can take

Consider a player with every Rare type, missing just one regional Rare. That particular mask has Gray and its other five regional colors. Use base rarity odds, no other powers or gifts, no eligible hidden color, two draws per ordinary pack and a fresh pity counter. This is a calculation for one difficult finish, **not** a forecast from the start of the game.

| Rule | Success when that mask appears | Median packs | 90% finish by |
| --- | ---: | ---: | ---: |
| Today, or just redirect non-gray | 25% | 151 | 498 packs |
| Proposed exploration | 62.5% | 61 | 198 packs |
| Exploration with +100% Color variants | 83.3% | 46 | 148 packs |
| Guaranteed local color | 100% | 39 | 123 packs |

An ordinary draw has one remaining color with weight 0.2 against Gray at 0.6. Redirecting variants alone changes nothing in this case. Converting half the repeats gives 25% + ½ × 75% = 62.5%. At four packs a day the median falls from about 38 days to 15. Even with guaranteed color, the last mask can still take a month for an unlucky player.

**Favorites can matter more than the map.** At the 80% favorite cap the proposed median becomes 14 packs if this mask is the favorite, or 252 packs if a different Rare is. Once Favorites are known, show the current favorite and its effect in the destination details, with a link to the Collection. Leave the heart alone. Test whether players feel pressured to move it. If they do, trial a voluntary pause for Favorites while exploring before adding another reroll system.

To reproduce the estimates, let `s` equal the target's share among Rares times its conditional color chance. Its share is normally 1/6, or 0.8 for a capped favorite and 0.04 for each other Rare. Start all unfinished probability at counter zero. On counters 0–19, advance `0.945²` of that counter's mass to the next one and return `(1 − 0.05s)² − 0.945²` of it to zero. At 20, return `(1 − 10s/11)(1 − 0.05s)` of that mass to zero. The remainder succeeds. Count packs until at most 50% or 10% remain.

## What a finished region gives

**Try +100 Protodermis on duplicates of the two masks originally worn there, up to the existing 400 per copy.** A visit to completed Ga-Wahi helps Rau and Kaukau in any color. A visit to Le-Wahi helps Mahiki and Miru. Players choose between looking for a color elsewhere and helping a pair they care about. Each village has a reason to return. All colors roll normally while visiting a finished village.

Use completion at the start of the pack. Apply the bonus from the next eligible pack, even if the player stays put. First copies still give zero. Round the ordinary amount once, add the flat bonus on eligible copies, cap it and then apply the existing max-level favorite transfer once. Never stack regions. Show the actual extra amount on the map, including when the company's powers already reach the cap. Let capped players enjoy the permanent village scene without needing a stronger economy. Once all six villages are complete, the whole island remains available for ordinary draws and each village still offers its own pair.

| Ordinary duplicate | Global 2× uncapped | Global 2× capped | Proposed local pair | Other masks under proposal |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 200 | 200 | 200 | 100 |
| 250 | 500 | 400 | 350 | 250 |
| 400 | 800 | 400 | 400 | 400 |

A Rare takes 3,000 Protodermis to reach level five. Global doubling can halve that work on every mask, including Vahi, and makes all finished villages interchangeable. Capping a global multiplier lets the player reach 400 with only +100% from their company. That weakens the reason to equip Miru and Rau.

With evenly distributed duplicates, the pair bonus adds about 16.7% to base Common and Rare income. With both local masks favorited at maximum strength it can add 80% before the cap. Test that combination against +50 per local duplicate. If leveling still crowds out exploration, use a one-time better gift pack per village plus the permanent illustration instead. A one-time gift is easier to balance but offers less reason to revisit.

## Feasibility and work order

**Moderate scope.** Alliance progress, paired colors, ownership, favorite transfers and saved draws already exist. The illustration and an accessible small-screen map are the largest new presentation work. The main technical risk is changing what a pack means between an X-ray look and its opening.

1. **Validate the pacing first.** In an isolated simulation compare current play, strict colors and the proposed rule using the same starting collections. Include fresh players and veterans, no powers and strong companies, fixed and changing favorites, gifts, Vahi and X-ray. Record the day of the sixth alliance, how many Common sides are already complete, packs to the first and sixth finished villages, time to full power and Golden Mask milestones, hidden finds and levels. Older [Chronicle estimates](2026-12-28-toa-turaga-chronicle-design.md) predate changes to powers and Favorites. Treat them as historical.
2. **Specify server rules and test them.** Derive access from [alliances](../../../lib/story/milestones.ts) and completion from [wearable masks](../../../lib/company/rules.ts). Reuse the existing color mapping, without passing alliance gift rules to `pickMasks`. Apply the effect at [color resolution](../../../lib/draw.ts) in the two eligible [pack flows](../../../lib/engine.ts). The weight formula there supersedes the older 80% Gray example in the spec's data model.
3. **Save only the destination.** Use one nullable stable region key per player, validated on the server. No progress counters, travel ledger or backfill. Use the existing pack lock for switches and opens. Prevent switches while an X-ray choice is pending, including from a second tab. Leave the existing look intact. Resolve keep or swap first. Read ownership at opening, persist the results and replay them on retries regardless of later travel. Follow the [player data rules](../../features/player-data.md) and use a throwaway database for tests.
4. **Build and playtest the map after review.** Start with the Home entry, a static six-region illustration and accessible labels. Test whether players can predict a Ga-Wahi find, explain a Gray result, identify their active favorite and return to normal draws. Check whether visits with only Commons still feel connected to the destination. Add regional details before adding any new resource or timer. Update the rules, UI and feature summaries alongside implementation.

Test the five-to-six alliance boundary, old saves, both regional grays, legacy Gray, Huna at zero and cap, two copies in one pack, all gifts, pending looks, simultaneous switches, retries, Vahi, secret variants, the completion pack, capped gains and transfer to a different mask. Verify that leaving exploration restores ordinary odds immediately and that no inventory or storage changes on travel.

### Decisions for review

- Prioritize missing colors with a 50% chance to convert repeat Gray, or make local colors mandatory. Prefer the former.
- Test +100 on the local pair against +50 and a one-time gift. Keep the 400 cap.
- Approve the island illustration and any player-facing words separately. No new narrative is assumed.
