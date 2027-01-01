# Packs

Two masks per pack, one free pack every 6 hours, three stored at most before powers. All draws happen on the server. How a pack looks as it opens is in [pack reveal](pack-reveal.md).

| Kind | Opened by | Touches timer and pity |
|---|---|---|
| Ordinary | `/api/packs/open` | Both |
| X-ray look, then keep or swap (Akaku) | The same route, `can_look` and `choice` | Only the pack that's opened |
| Called forward (Vahi) | `/api/packs/time` | Pity only |
| Gift from the crab, a region's Toa, Sounds of Mata Nui or a [friend](friends.md) | `/api/packs/gift` | Neither |
| Starter | The [tutorial](tutorial.md) | Neither |

## Code

- `lib/engine.ts`: each kind of open, from odds to saved masks. `lib/draw.ts`: the draw itself, pure.
- `lib/packs/service.ts`: the transaction's steps. `reserve.ts` and `replay.ts`: sending an open twice. `look.ts`: what a look tells.
- `lib/exploration/`: packs found in a region. `regions.ts` has the six, `rules.ts` what's missing, the colors and the pair's protodermis, and `pick.ts` the masks. `chooseRegion.ts` saves the choice, and `words.ts` has the approved lines. `lib/packs/promises.ts`: the colors a look has settled.
- `lib/packTimer.ts`, `lib/timeCalls.ts`: storage and Vahi's uses. `lib/constants.ts`: every number.
- Page: `app/hooks/usePackOpening.ts`, `app/lib/packRequest.ts`, `app/lib/crabPacks.ts`.
- Tests: `draw`, `engine`, `discovery`, `gift`, `packLook`, `timePack`, `hiddenColorPacks`, `favorites`, `saveFavorites`, `exploration`, `localPick`, `localPacks`, `localEngine`, `exploration.db`. `drawSequence` and `engineSequence` hold what packs outside a region bring: if one changes, so have everyone's packs.

## Watch out

- The browser never sends odds, powers or results, and never learns a result early. A look shows masks, not colors: those aren't drawn until the pack opens, apart from one promised while exploring, which no page is told. A look in a region does say which color of it is still missing (`missing_color`), from what the player has found alone.
- Nothing tells the browser that a companion's hidden color is possible.
- Every open can be sent twice and gives the same masks. A gift opens once per moment, and a friend's pack once.
- A favorite mask can take the place of a duplicate (`lib/favorites.ts`), while someone wears a Kaukau or a Ruru. Never in a region's pack or the starter pack. At its highest level it passes its protodermis on to another mask (`openMasks`). Without favorites the same random numbers are drawn in the same order.
- Exploring only changes stored packs and packs called forward. Never a gift or the starter pack. The player chooses a region on the map: see [home](home.md).
- Pity counts packs, not masks: after 20 without a Rare or better, the next one has one.

## Details

- Rules: [opening](../spec.md#3-pack-opening), [Vahi](../spec.md#vahi-calls-time-forward), [gifts](../spec.md#6-the-chronicle-and-the-crabs-packs)
- Odds: [drop algorithm](../spec.md#pack-drop-algorithm-deterministic-logic), [hidden colors](../spec.md#hidden-colors), [exploring a region](../spec.md#exploring-a-region), [X-ray](../spec.md#x-ray-akaku), [Discovery](../spec.md#discovery-logic-favor-new-masks), [favorite masks](../spec.md#favorite-masks)
- Why: [X-ray](../superpowers/specs/2026-12-28-akaku-xray-design.md), [calling time forward](../superpowers/specs/2026-12-29-call-time-forward-design.md), [milestone gifts](../superpowers/specs/2026-12-29-milestones-design.md)
