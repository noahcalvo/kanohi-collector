# Exploring Mata Nui: pacing results

Step 1 of the [proposal](../2026-12-31-mata-nui-exploration-proposal.md), 31 December 2026. A simulation only: nothing in the game changed, and Noah has approved neither the odds nor the ceiling.

## Recommendations, for Noah to decide

1. **No promotion.** The search alone already finishes all six villages three to four times sooner than today for most players. Promotion takes another 40% or more off that and adds about a third more Rares while it's on. The proposal says to remove it first if regions finish too quickly, and they do.
2. **Allow 800.** It only matters to companies above +100% Protodermis. For a company at +300%, a hard 400 makes the village's bonus worth nothing. In whole playthroughs 800 brings the last full mask about 9% sooner than 400 at most.

Two things to know before deciding:

- **Even without promotion, regions go quickly**: about 4 days each for a strong company, 10 with no powers. Then only the pair's bonus is left to come back for.
- **800 reaches more than two masks.** A full favorite passes its 800 on to any mask of its rarity. See [the ceiling](#800-or-400).

## How it was run

```bash
npx vite-node scripts/simulate-exploration.ts -- --players 200 --seed mata-nui
```

It takes about two and a half minutes on ten cores and prints every table in full, with more scenarios than are shown here. 200 players in each scenario, and 4,000 for the last find. Each player is played once up to the start, then copied, so all three rules begin from the same collection. Medians can be off by about 5%, 90th percentiles by more.

Drawing masks, opening them, leveling, gifts, alliances, memories, powers and Favorites are the game's own functions. The timer, pity and the order of gifts are short copies of what `lib/engine.ts` does. The proposed rules are in `scripts/exploration/rules.ts`. The simulated player is in `player.ts`. Tests check the proposed rules, and that an ordinary pack matches the real engine's for the same seed.

**Assumptions**

- **Packs per day:** visits at 8, 12, 17 and 22 o'clock, opening everything stored. That's 4 packs a day with no powers, and about 5 with a strong company before the sixth alliance, then 7 to 9. "One visit a day" is at 19 o'clock.
- **Strong company:** once a day everyone puts on what adds the most, up to each limit: speed, Rarity odds and Color variants first, then Protodermis, then Favorites. "No powers" is a lower bound that nobody really plays.
- **Regions:** the player stays until a village is finished, then goes to the one missing the fewest Rares. After the sixth they return to the whole island.
- **Favorites:** "fixed" is one random Common and Rare, kept forever. "Changing" always marks a mask that is still missing.
- **X-ray:** a pack is swapped if it holds neither Vahi nor anything still to find.
- Scenes are watched and gifts opened at once. A Pakari is tried on as soon as it's found.

**Not modeled:** friends' packs, missed days, switching regions to suit a favorite, putting on masks for one pack, storage as a reason to choose a mask, and whether a visit feels good. No real players' collections were used.

## The simulator agrees with the proposal

Packs to the last blue Miru, median / 90th percentile.

| Rule | Proposal | Calculated | Drawn |
| --- | ---: | ---: | ---: |
| Current game | 151 / 498 | 151 / 498 | 147 / 506 |
| Search only | 14 / 40 | 14 / 40 | 14 / 41 |
| Search and 2.5% promotion | 7 / 22 | 7 / 22 | 7 / 21 |
| Search and 50% promotion | 1 / 2 | 1 / 2 | 1 / 2 |

The other figures are right too: 89% of packs with two Commons, 7.3625% and 52.25% Rares per slot, 10.7%, 15.1% and 77.7% per pack, the Huna table, and four duplicates instead of eight.

## When exploration starts

Median / 90th percentile. No village is finished yet in any of these.

| Player | Day of the sixth alliance | Packs by then | All six Common sides complete | Rares found, of 36 |
| --- | ---: | ---: | ---: | ---: |
| Strong company, gifts, Vahi, fixed favorites (base) | 20 / 31 | 97 / 169 | 54% of players | 15 / 18 |
| Base, no gifts | 32 / 47 | 155 / 245 | 70% | 10 / 13 |
| Base, one visit a day | 27 / 44 | 99 / 166 | 54% | 15 / 18 |
| No powers, gifts and Vahi | 33 / 58 | 153 / 295 | 80% | 15 / 18 |
| No powers, gifts or Vahi | 60 / 111 | 241 / 446 | 92% | 10 / 14 |

So most players arrive with every Common side done, and promotion would be on from the first visit.

## Promotion or none

Packs after exploration starts, median / 90th percentile.

| Player | Village | Current | Search only | With promotion |
| --- | --- | ---: | ---: | ---: |
| Base | first | 230 / 419 | 24 / 50 | 12 / 29 |
| | sixth | 607 / 958 | 154 / 222 | 95 / 134 |
| Base, no gifts | sixth | 827 / 1122 | 222 / 307 | 135 / 180 |
| Base, no Vahi | sixth | 633 / 965 | 157 / 218 | 97 / 132 |
| Base, X-ray | sixth | 464 / 715 | 137 / 191 | 87 / 122 |
| Base, changing favorites | first | 75 / 143 | 20 / 41 | 11 / 26 |
| | sixth | 126 / 190 | 127 / 175 | 83 / 113 |
| Base, no favorites | sixth | 157 / 249 | 110 / 164 | 70 / 98 |
| Base, one visit a day | sixth | 593 / 928 | 157 / 224 | 98 / 139 |
| Base, new region each visit | first | 230 / 419 | 64 / 109 | 35 / 72 |
| | sixth | 607 / 958 | 153 / 218 | 96 / 137 |
| No powers, gifts and Vahi | first | 347 / 600 | 38 / 78 | 21 / 44 |
| | sixth | 1193 / 1720 | 325 / 442 | 182 / 250 |
| No powers, gifts or Vahi | first | 590 / 961 | 54 / 105 | 31 / 61 |
| | sixth | 1538 / 2169 | 475 / 562 | 255 / 345 |

In days to the sixth village:

| Player | Current | Search only | With promotion |
| --- | ---: | ---: | ---: |
| Base | 66 / 97 | 22 / 33 | 15 / 21 |
| Base, one visit a day | 106 / 163 | 32 / 47 | 20 / 31 |
| No powers, gifts and Vahi | 196 / 288 | 60 / 84 | 34 / 49 |
| No powers, gifts or Vahi | 384 / 542 | 119 / 141 | 64 / 87 |

- **A fixed favorite Rare slows today's game a lot.** With a strong company it takes up to 80% of Rares, so the sixth village comes at 607 packs instead of 157 without one. The search hides most of that cost (154 against 110), because a favorite can't replace a successful find.
- **For a strong company that keeps marking what's missing, the search isn't faster overall** (127 against 126). It gives a choice of who comes first: the first village takes 20 packs instead of 75.
- A random order gives the same totals. The first village then takes 35 packs instead of 24.

### Full power, Golden Masks, levels and hidden finds

Packs after the start. The sixth Golden Mask comes with the sixth village.

| Player | Moment | Current | Search only | With promotion |
| --- | --- | ---: | ---: | ---: |
| Base | first Toa at full power | 4 / 97 | 1 / 21 | 1 / 10 |
| | all twelve residents at full power | 251 / 426 | 138 / 202 | 85 / 124 |
| | first Golden Mask | 230 / 419 | 24 / 50 | 12 / 29 |
| Base, no favorites | all twelve residents at full power | 66 / 124 | 93 / 149 | 61 / 91 |
| No powers, gifts and Vahi | all twelve residents at full power | 425 / 710 | 291 / 400 | 162 / 227 |
| | first Golden Mask | 347 / 600 | 38 / 78 | 21 / 44 |

- **The first Golden Mask moves up the most**, from about a month after the sixth alliance to 4 days in the base. If that moment is meant to be rare, this matters more than the villages do.
- Without favorites, staying in one region delays full power for everyone together, because a Toa only needs four of six.

| After 100 packs | Current | Search only | With promotion |
| --- | ---: | ---: | ---: |
| Base: Rares drawn | 19 / 25 | 19 / 24 | 26 / 33 |
| Base: Common levels, of 60 | 40 / 55 | 40 / 55 | 40 / 55 |
| Base: Rare levels, of 30 | 20 / 30 | 20 / 30 | 22 / 30 |
| No powers: Rares drawn | 11 / 15 | 11 / 15 | 15 / 20 |

| Found within 300 packs: Jaller / Onepu / Maku | At the start | Current | Search only | With promotion |
| --- | ---: | ---: | ---: | ---: |
| Base | 30 / 32 / 0% | 72 / 71 / 51% | 82 / 81 / 53% | 78 / 77 / 49% |
| No powers, gifts and Vahi | 35 / 35 / 1% | 81 / 79 / 77% | 79 / 76 / 77% | 82 / 86 / 73% |

Guaranteed slots don't clearly delay the companions. The differences are mostly within what 200 players can show.

### Veterans

The same players, with exploration arriving later. Packs to the sixth village.

| Player | Villages already finished | Current | Search only | With promotion |
| --- | ---: | ---: | ---: | ---: |
| Base, since 45 days | 0 / 3 | 438 / 777 | 92 / 165 | 56 / 96 |
| Base, since 180 days | 6 / 6 | 0 / 0 | 0 / 0 | 0 / 0 |
| No powers, gifts and Vahi, since 180 days | 4 / 6 | 336 / 926 | 38 / 112 | 21 / 68 |
| No powers, gifts or Vahi, since 365 days | 4 / 6 | 336 / 915 | 30 / 101 | 17 / 58 |

**A strong player of half a year has nothing left to search for.** They would usually find six lit villages on their first visit, with every mask at its highest level. For them the map has to be worth it by itself.

## 800 or 400

One finished village with fixed powers, every mask starting at level one. This is the most the bonus can do. Packs until full, median / 90th percentile.

| Company | Where | Kaukau | Rau | All six Rares | All six Commons |
| --- | --- | ---: | ---: | ---: | ---: |
| +0% | whole island | 1620 / 1937 | 716 / 769 | 1998 / 2267 | 779 / 817 |
| | Ga-Wahi, 400 or 800 | 786 / 1083 | 359 / 405 | 1923 / 2273 | 774 / 815 |
| +100% | whole island | 772 / 1043 | 360 / 408 | 1060 / 1287 | 404 / 431 |
| | Ga-Wahi, 400 or 800 | 392 / 611 | 180 / 208 | 1027 / 1256 | 401 / 432 |
| +300%, no favorites | whole island | 231 / 351 | 194 / 225 | 344 / 437 | 224 / 247 |
| | Ga-Wahi, 400 | 225 / 342 | 192 / 223 | 348 / 458 | 226 / 247 |
| | Ga-Wahi, 800 | 112 / 185 | 97 / 119 | 337 / 453 | 223 / 245 |
| +300%, both favorites | whole island | 48 / 75 | 40 / 44 | 240 / 295 | 192 / 198 |
| | Ga-Wahi, 400 | 48 / 76 | 40 / 44 | 237 / 292 | 193 / 197 |
| | Ga-Wahi, 800 | 24 / 44 | 21 / 24 | 137 / 174 | 108 / 113 |
| +300%, both favorites full | whole island | done | done | 199 / 248 | 160 / 165 |
| | Ga-Wahi, 400 | done | done | 198 / 251 | 160 / 165 |
| | Ga-Wahi, 800 | done | done | 113 / 154 | 90 / 94 |

The +300% rows also have full Rarity odds, and favorites at their 80% limit where there are any. **With both local masks as favorites, 800 fills everything about 43% sooner**, almost all of it passed on from the two that are full.

That extreme is rare, because levels are gained on the way. Packs after the sixth alliance until all twelve masks are full, with the search and no promotion:

| Player | No bonus | 400 | 800 |
| --- | ---: | ---: | ---: |
| Base, goes back after the sixth village | 215 / 323 | 214 / 322 | 211 / 308 |
| Base, stays in each village until its pair is full | 266 / 515 | 251 / 487 | 250 / 491 |
| Base without favorites, goes back | 255 / 340 | 255 / 339 | 232 / 308 |
| Base without favorites, stays | 278 / 414 | 260 / 382 | 246 / 360 |
| No powers, gifts or Vahi, goes back | 1731 / 2057 | 1482 / 1718 | 1482 / 1718 |

When a village is finished, about 10% of base pairs are already full, and about half of base companies are above +100%, where the two ceilings begin to differ. If the passing-on turns out to be too much, one fix is to pass on only the ordinary amount. That rule is new and wasn't tested.

## Notes on the proposal

- **One statement is wrong.** The 800 ceiling is said to apply to "those two masks only". A full favorite passes the 800 on, so any mask of that rarity can receive it.
- **The Discovery test needs a code change.** Today `discoveryReroll` in `lib/draw.ts` still asks for random numbers when all six types are known, and swaps one known mask for another. The odds stay the same but the sequence doesn't, so the same seed gives different packs. The simulation skips Discovery once every type of the rarity is known. Step 2 must do the same in a region.
- **Promoted slots and Discovery.** "Preserve that same preference" can be read with or without the rerolls. The simulation includes them while a type is unknown. It rarely matters.
- **Favorites and new types.** The simulation keeps a type nobody has seen, even if a favorite is in the same group, as the game does now.
