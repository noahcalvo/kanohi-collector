# Akaku's X-ray: design

**Status:** design approved by Noah on 2026-12-28. He picked "Keep it or swap it" from the [playable proposals](2026-12-28-akaku-xray/proposals.html). Items marked *(my call)* were decided by Claude and are his to change.

## Why

Akaku is one of six masks a player can choose on day one, and the only one of them with no power. It was always meant to have one: the first version said it "allows for occasional inspection of mask packs". This builds that, as something the player does, and with a choice at the end of it.

## What happens

1. The player opens a pack. Sometimes, because someone wears an Akaku, the pack arrives with the scope over it.
2. They slide the scope across the pack. Inside it, the pack turns to pale film and the masks show as X-rays. A mask stays visible once the scope has rested on it. "Look for me" does it for them in about a second.
3. With both found, the pack shows what each one is:

```
        [ pack, two X-rayed masks ]

             Keep this pack?
   Huna, level 4        Miru, new
   3 colors to find

        [ Keep it ]  [ Swap it ]
```

4. **Keep it:** the pack is torn open as usual. As the player knows the shapes, the dark mask asks "What color is it?" instead of "Which mask is it?"
5. **Swap it:** the pack slides away and a new one slides in. It can't be looked into or swapped. It is torn open as usual, with "Which mask is it?"

X-rays show shape, never color. This isn't only hidden from the player: a pack's colors aren't drawn until it's opened.

"3 colors to find" is there because a Common you already own may still be worth keeping for its colors, which bring characters closer *(my call)*.

## Rules

- **How often.** 10% of packs per level of the Akaku, at the wearer's share of power. Kopaka in his own white Akaku has full power from the start, so that's 1 pack in 10 at level 1.
- **Limit.** Everyone's Akaku adds up, to 50% of packs *(my call)*. Kopaka reaches it alone at level 5. Having a limit is also what lets a Golden Akaku exist later.
- **It's pure chance.** At 4 packs a day, a level 1 Akaku gives a look about every two and a half days, sometimes longer.
- **The new pack** has the normal odds and the powers worn at that moment.
- **The guaranteed Rare** after 20 packs without one stays with the pack that gets opened. A pack that was swapped away doesn't count toward it or use it up.
- **The tutorial's starter pack** never gets a look, as powers don't apply to it.
- **Gift packs** don't exist yet. Whether they can be looked into is for that step to decide.

What it's worth, from a simulation with the guaranteed Rare included, swapping whenever both masks are Common:

| | Packs with a Rare or better | Against no power |
|---|---|---|
| No power | 11.8% | |
| Akaku, level 1 | 12.6% | +7% |
| Akaku, level 5 | 15.9% | +35% |
| Pakari, level 1 | 12.7% | +7% |
| Pakari, level 2 and up | 13.5% | +15% |

The proposals first said 9% and 44%. Those left out the guaranteed Rare. For comparison, a level 5 Kakama gives up to 50% more packs of every kind.

## Never lost, never doubled

- **A look is saved the moment it's given**, and the pack isn't spent until it's opened. If the player closes the app halfway, Home still shows the pack, and "Open pack" returns to the same two masks.
- So reloading can't give a second look or a different pack, and at most one look waits per player.
- Taking off the Akaku, or changing any other mask, doesn't change a look that is waiting.
- Keep and Swap are each safe to send twice, with the protection against lost connections that opening a pack has today. A repeated Swap shows the same new pack.
- If the pack was already opened on another device, choosing says so and opens nothing.

## Not doing

- Looking into packs from Home, or before a pack is ready.
- Seeing colors, choosing between several packs, or more than one swap.
- Changing pack odds, level costs or the pack timer.
- A counter or meter for the next look. It would be a HUD.
- Sound.

**It fails if** a look feels like a chore on the tenth pack, if a player can lose a pack or get a free second look, if it spoils the color, or if it turns the page dark.

## Approaches

**What a look gives you**

| Way | Trade-off | Outcome |
|---|---|---|
| Look inside, then open | Smallest, but never changes what you get | Dropped |
| **Keep it or swap it** | Needs a saved look. Two unwanted Commons are an easy swap | **Noah's pick** |
| One look, three packs | Same odds, a new screen and one more step | Dropped |

**How the look is remembered** *(my call)*

| Way | Trade-off | Outcome |
|---|---|---|
| Work it out again from a fixed seed | Nothing to store, but changing a mask would change the pack, which is a free second look | Dropped |
| A table of looks | Keeps a history, but it's a second thing to lock and keep in step | Dropped |
| **On the row that holds the pack timer** | One new column. Opening a pack already locks this row, and a guest's row stays theirs when they sign up | **Picked** |

## How it's built

- **Database:** one new column on `UserPackProgress`, the ids of the two masks a waiting look has found, empty by default. A small SQL file adds it to the live database. The site works before and after it runs, but it has to run before this ships.
- **Only a look or an open may write that column.** The status check rewrites the timer without a lock, so it must not carry the column along.
- **Drawing splits in two:** first which masks, then their colors, protodermis and levels. A look does the first half and saves it. Opening does the second.
- **`POST /api/packs/open`** may answer with a look instead of an opened pack. The choice goes to the same route, with the same request id and `keep` or `swap`. Without a choice, a waiting look is simply returned again. A look carries names, rarity, level and colors to find, and no color.
- **The reveal** gets one new stage between waiting and sealed. Keep and Swap both go back to waiting while the server answers.
- **The X-ray** is drawn from each mask's existing relief file, on a plain canvas, in one set of ice blues that `docs/UI.md` will name. If the file doesn't load, the mask shows as the plain dark shape.
- Each choice is logged as an event, to see later how often players swap.

**Order.** This is built after the Toa and Turaga arrivals land, as both change the same pack and power code. It takes one plan.

## Limits

- **Without dragging:** "Look for me" works by touch, mouse and keyboard. Space and Enter press it when nothing else has focus.
- **Screen readers** hear that the pack can be looked into, then both masks by name with the question, and what a swap did.
- **Reduced motion:** the scope doesn't drift by itself, found masks appear at once, and a swap fades.
- **Size:** on a 375×667 screen, the pack, both masks' facts and both buttons fit without scrolling.
- The scope is touched only on the pack, so the page still scrolls around it.

## Words

For Noah to edit and approve. The app uses them exactly.

| Where | Words |
|---|---|
| A look, Kopaka wearing it | Kopaka turns his scope on the pack. "Hold still." |
| A look, anyone else | Tahu's Akaku can see into this pack. |
| A look, you | Your Akaku can see into this pack. |
| Help button | Look for me |
| One mask found | One more in there. |
| Both found | Keep this pack? |
| Buttons | Keep it · Swap it |
| After a swap | A fresh pack. No looking this time. |
| The dark shape, after keeping | What color is it? |
| The same, for Vahi, which is always gold | No line |
| Already opened elsewhere | This pack was already opened. |
| The power's name | X-ray |
| Its strength | Sees into 10% of packs |
| What it does | Sometimes shows the masks in a pack before you open it, and lets you swap that pack once |
| Akaku's description | Great Mask of X-Ray Vision, showing what some packs hold. |

If several characters wear an Akaku, the line names the one giving the most power, and Kopaka on a tie *(my call)*.

## Checks

- **Tests:** how often looks come at each level and share, and the limit; that a waiting look survives a repeat, a reload and a change of masks; keep and swap each opened once however often they're sent; no color in a look; the guaranteed Rare after a swap; the starter pack; the new stage, including a slow server, an error and a retry; every line above.
- **In a browser:** the whole flow at phone and desktop size, by drag, by button, by keyboard, with reduced motion, and with a slow and a failed save; closing halfway and coming back.
- **By Noah on his phone:** how the scope feels under a finger, and whether it's still fun the tenth time.
- **Docs:** `docs/UI.md`, `docs/spec.md` and the README's list of powers match.

## Left to the builder

How the draw is split, the exact shape of the API answers, the scope's drawing and timing (the proposals are the reference for its look), and file layout.
