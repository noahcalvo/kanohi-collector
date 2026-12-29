# Call time forward: design

**Status:** the power is from [step 3 of the Chronicle design](2026-12-28-toa-turaga-chronicle-design.md#step-3-the-light), approved by Noah on 2026-12-28. On 2026-12-29 Noah asked for it to be built and changed one rule: the pack opens at once, while Vahi is still worn. Items marked *(my call)* were decided by Claude and are his to change.

## Why

Vahi is the only mask whose power does nothing. It's also the rarest, so finding it should lead somewhere.

Noah, on the pack it brings:

> You should need to open the awarded pack while still wearing vahi, so the downside is that the player can't use an additional buff for the vahi packs.

So wearing it is a real choice: an extra pack, or your own mask's power on the packs you already have.

It serves **Wonder**. It must not become a chore or a clock to obey (**Tranquility**): uses wait for the player and never expire.

## What it does

- While you wear Vahi, Home has **Call time forward** under the pack. It opens a pack on the spot.
- One use at level 1, two at level 2, three at level 3. Each returns 20 hours after it was spent, whether or not Vahi is still worn.
- The pack never goes into storage, so it can't be kept for another mask. The pack timer and the stored packs aren't touched.
- It's drawn with the powers of the company as it is then. Vahi fills your place, and it only gives this one power. Your friends' powers count.

| On Home | When |
|---|---|
| Nothing | You aren't wearing Vahi |
| **Call time forward**, "Opens a pack right away. 2 uses left." | A use is left |
| "You can call time forward again in 14h 3m", then "in less than a minute" and "in a moment" | None is left |
| **Call time forward**, "The pack you called is still waiting for you." | The answer was lost on the way. Shown even without Vahi, as the pack was already opened. |

## Exact cases

- **It works with full storage**, as nothing is stored *(my call; the first design refused it)*.
- Otherwise it's an ordinary pack: two masks, the normal odds, and it counts toward the guaranteed Rare *(my call)*.
- **An Akaku can't look into it** *(my call)*. A look waits for a choice, and this pack doesn't wait. It's the same for the crab's packs.
- Asking twice with the same request id gives the same masks and spends one use. Two different requests at once can't spend the same use.
- Taking Vahi off and putting it back on doesn't bring a use back.
- A level gained brings its extra use at once.

## Approaches

| How uses are counted | Trade-off |
|---|---|
| **From the saved events** *(my call)* | Every open already saves one in the same transaction, so there's no database change. The events must then be kept for at least 20 hours, and nothing deletes them today. |
| A new table | Its own place, but Noah has to run SQL on the live database for something already saved |
| Times on the pack timer's row | The status check saves that row without a lock and could undo a use |

## Claude's calls, for Noah to change

- All new words, except "Call time forward".
- **Your powers** gets a row for it while you wear Vahi. Without it, "Nobody gives these yet" doesn't mention it, so nothing gives Vahi away.
- **Sound:** none of its own. The pack that opens has its sounds.
- **Motion:** none of its own. Masks stay still.
- The friend bonus that Vahi stood for in the code is removed. It was never built.

## Not included

- The scene of the light, the Toa's head and Golden Masks. No new text hints at them.
- Any change to the database.
