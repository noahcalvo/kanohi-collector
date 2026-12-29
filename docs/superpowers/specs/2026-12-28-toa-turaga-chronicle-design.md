# Toa, Turaga and the Chronicle: design

**Status:** design approved by Noah on 2026-12-28. Items marked *(my call)* were decided by Claude and are his to change.

**Changed on 2026-12-29:** gray now has to be found, like any other color. Where this design says you can always wear a mask in gray, that's only true once you've found it, or for a mask from before the change. The rule is in [the spec](../../spec.md#5-equip).

**Changed again on 2026-12-29:** a Toa gives full power at 4 masks in their color instead of 3, for players who already had 3 as well. The numbers and expected days below are from before that.

## Why

Playing takes about two minutes a day, then the player waits for packs. Noah wants more to do, while keeping "the core of the game core": opening packs, collecting and equipping. He also said "the flavor/lore is almost more important than the feature and should guide how it's implemented."

Today's milestones run out after about a month. This design gives the collection a cast, a story and goals that last most of a year.

## Goals

1. A new player meets a Toa and usually two or three Turaga on day one.
2. Every color and every duplicate brings something closer.
3. Meeting a character feels like a story moment, not an unlocked slot.
4. Fans of the 2001 to 2003 story recognize it. Everyone else can follow it.

## Not doing

- Mask hunts, mini games, trading, or a map of Mata Nui. Each may get its own design later.
- A visible currency.
- A power for Akaku. It still has none, so Kopaka in his own mask does nothing yet.
- Changing pack odds, colors, level costs, or the pack timer.
- Portraits. Characters are the head, their eyes and a mask.

**It fails if** it feels like a checklist or a game HUD, if anything expires or nags, if arrivals become popups to dismiss, if an existing player loses masks or stored packs, or if the game gives away who the player is before the light arrives.

## The story

The player wakes on a beach with no memory, wearing a scuffed, pale blue mask with no power. Makuta's mist lies over the island. They meet the Turaga in their villages, find the Toa lost in their regions, and earn their favor. They write it all down. When gold light reaches them, they become the Toa of Light, and the Turaga call them **Takanuva** for the first time.

The player is Takua, but the game never says that name, before or after the light. Until it arrives they are only "you". Becoming Takanuva is the intended reveal, and nothing before it gives it away.

- Mist is pale. `docs/UI.md` rules out dark themes.
- Hints, all unnamed: a crab who is very pleased to see you (Pewku), a Ta-Koro guard who greets you like an old friend (Jaller), and knowing how to lava surf.
- The blue mask is a Pakari. The game only calls it "your old mask".
- We knowingly bend the original story: there, the Mask of Light makes Takua a Toa, not the Mask of Time.
- All text is newly written, two or three short sentences a scene. **Noah approves every line before each step ships.**

> *Smoke on the ridge. A figure in red kneels in the ash, turning a mask over in his hands. "I know this," he says. "I don't know why."*
> **Tahu has joined you.**

## The cast

Thirteen characters, each wearing one mask. **Each color of a mask counts as its own mask**, as in the original story, where all six Toa collect their own six Great Masks. Tahu can wear a red Hau while Gali wears a blue one.

Only the same mask in the same color can't be worn twice. That can only come up with you, as no two characters share a color: if Tahu has your red Hau, you can still wear the gray one. A mask's level is shared by all its colors.

| Region | Toa (wears Rares) | Eyes | Turaga (wears Commons) | Eyes |
|---|---|---|---|---|
| Ta-Wahi, fire | Tahu, red | Red | Vakama, orange | Amber |
| Ga-Wahi, water | Gali, blue | Yellow | Nokama, periwinkle | Pale yellow |
| Le-Wahi, air | Lewa, green | Lime | Matau, lime | Yellow-green |
| Po-Wahi, stone | Pohatu, brown | Orange | Onewa, tan | Peach |
| Ko-Wahi, ice | Kopaka, white | Blue | Nuju, light gray | Pale blue |
| Onu-Wahi, earth | Onua, black | Green | Whenua, dark gray | Pale green |

Noah approved the eye colors in the mockups. No reliable list of the originals was found.

- **You** wear any mask in any unlocked color, or gray. Only you can wear Vahi.
- **A Toa** wears any Rare you have unlocked in their color, and it always shows in that color. **A Turaga** does the same with Commons.
- Matatu's own color is white, which no other Common has. White counts as light gray for Nuju *(my call)*.

### Joining and favor

"Masks in their color" means different masks, 0 to 6.

| | Joins at | Full power at | Then |
|---|---|---|---|
| Toa | 1 | 3 | Golden Mask at 6 |
| Turaga | 1 | 6 | |
| You | From the start | First gold: Vahi or any Golden Mask | |

- Until then, a mask gives half its power, as a Turaga's does today.
- **A Toa in their own Great Mask always has full power**, such as Tahu in a red Hau. Without this, choosing Hau in the tutorial would give nothing: half of its +1 pack storage rounds down to 0.
- A new character arrives wearing the mask that brought them. A first red Miru brings Tahu, wearing it.
- **Powers from everyone add up, to a limit.** Four limits exist today: +20% rare odds, +60% pack timer speed, 50% discovery and +150% color unlocks. Protodermis and pack storage have none, so they get +100% and +10 packs *(my call)*. Without them, six Toa in Hau and six Turaga in Matatu could store over 60 packs.
- When a power is at its limit, the equip choice says so and names who is already giving it, so nobody wastes a mask on it unknowingly.

### Heads

- Toa and Turaga use today's head in today's gray. Only the eye color differs. Eyes keep a pale center with the color as the glow around them, because plain red disappears behind a red mask.
- You have a Matoran's head, drawn from a photo of the real part, in `public/matoran-head`. Its eyes have their own shape and sit two of the drawing's pixels lower than the Toa's, so the head goes up that much behind a mask (`headRaise`). Masks stay where they are.
- With nothing equipped, you wear the old blue mask (`public/masks/6/perriwinkle.png`, which no pack contains).
- As the Toa of Light you get the normal head. The old mask stays in the album as a keepsake, outside the count of 13.

## Approaches

**How the game remembers the story**

| Way | Trade-off | Outcome |
|---|---|---|
| Work it out from the collection each time | Least to build, but no dates, no way to know which scenes were seen, no safe one-time gifts | Dropped |
| **Save each moment when it happens** | A little more to build, plus a catch-up for existing players | **Noah's pick** |
| A general quest system in the database | Ready for events, but by far the most work, and repeats what the collection shows | Dropped; saved moments could move to it later |

**Order:** one design, built and shipped in three steps, each with its own plan. Noah picked this order.

## How moments are saved

- One list in the code defines every entry and when it is reached, judged only from the player's masks, colors and levels.
- One check compares that list with the entries already saved and saves what's missing. A player can have each entry only once, however many requests overlap.
- It runs in the same save as every pack open and the tutorial's mask and pack, and on each visit. The visit also catches up existing players.
- An entry holds when it was reached, whether its scene was seen, and whether its gift was opened.
- **All entries except hidden ones are saved from step 1**, so dates are right when the Chronicle page arrives. Entries found by an existing player's first check go under "Before the Chronicle", without a date.
- A guest's entries stay with them when they create an account.

## Step 1: the arrivals

**Home.** The two slots are replaced by your company. Noah picked these layouts from the [mockups](2026-12-28-toa-turaga-chronicle/mockups.html): six villages for Home, a short card for one character, and a list for "Who wears it?".

```
            [ pack ]
        2 packs ready · Open pack

              You
          [ old mask ]
     Your old mask · No power

 Ta-Wahi             Ga-Wahi
 [Tahu] [Vakama]     [ ~ ] [ ~ ]
 Tahu and Vakama     Someone is out there
 ... six villages, two in a row on a phone, three on a computer
           ~ a shape in the mist
```

- Tapping a character shows their mask, its power, favor so far ("Red Rares 2 of 3") and the masks they can wear.
- Tapping a shape says only where someone is: "Someone is out there in Le-Wahi."
- **Equipping** from the Collection or a pack asks "Who wears it?" and lists you and the characters who can wear that mask now, with what they wear and the power they'd give. The current warning before a swap that costs stored packs stays, and only a swap the player confirms may cost any.
- The mask you wear can be in any unlocked color that nobody else is wearing, or gray. You can still pick how a mask looks in the Collection, which doesn't change what anyone wears.

**Scenes.** An arrival plays full screen after the pack closes: mist parts, the eyes light up, the text appears, then "Tahu has joined you." Several play one after another. A scene missed by closing the app plays on the next visit to Home. Scenes can be skipped, and reduced motion only fades. Reaching full power is a short line in the character's voice, shown after the pack closes, not a full scene *(my call)*.

**Tutorial.** Same steps, new story: it opens on the beach, and the page about slots explains the company. Claiming a Great Mask brings its Toa. *(Added on 2026-12-29: that Toa arrives without a mask, and the claimed one is put on them as they join.)* Turaga from the starter pack arrive after it.

**Existing players**

- Each mask worn now goes to whoever gives it the most power. On a tie, the character matching its current color comes first, then you.
- Everyone they've already earned appears in one combined scene, not twelve.
- **No stored pack is lost.** If storage shrinks, extra packs stay until opened and only earning pauses. Today's code trims them in both the timer and equip code, so that has to change.
- Someone wearing a gray Rare in today's Toa slot drops to half power until they have its color or Vahi. The new slots should more than make up for it.

Having Vahi gives you full power from this step on. Its scene comes in step 3. Until then the game doesn't mention Golden Masks: a Toa's favor is shown up to full power, and reaching 6 is saved quietly.

## Step 2: the Chronicle

A page of dated entries, newest first, reached from the main navigation, with progress toward the next ones. Nokama's arrival gives you the title of Chronicler. *(Changed on 2026-12-29: she asks you for a drawing, and the title comes with it. See [the ferry](2026-12-28-toa-turaga-chronicle/story-chronicle.md#the-ferry).)*

| Chapter | Entries | Count | Gift |
|---|---|---|---|
| Arrivals | Each Toa and Turaga joins; the light | 13 | |
| Favor | Toa at 3 and 6, Turaga at 6 | 18 | |
| Discoveries | All 6 Commons; all 6 Rares | 2 | Pack; better pack |
| Colors | One mask in every color | 12 | Pack for Commons, better pack for Rares |
| Mastery | Each Common at levels 5, 6, 7, 8 and 10 | 30 | Pack |
| | Each Rare at levels 2, 3 and 5 | 18 | Better pack |

Levels 6, 7 and 8 were added after Noah saw this list. Without them, the longest wait in months 2 and 3 is about 17 days. With them it is about 8.

**Gift packs** are brought by the crab and wait on Home until opened.

- Two masks with the normal odds and your powers. A **better pack** has one mask that is Rare or Mythic for certain.
- They don't use pack storage or the timer, and don't touch the count toward a guaranteed Rare *(my call)*.
- Each opens exactly once, with the same protection against lost connections as normal packs.
- Existing players receive every gift they've already earned.

## Step 3: the light

- **Becoming the Toa of Light.** The first gold plays the game's biggest scene. The Matoran head gives way to the Toa's, and you are named Takanuva from then on. Players who already have gold see it on their next visit.
- **Call time forward**, Vahi's power while you wear it: a full pack arrives now, and the running timer isn't affected. You get one use at level 1, two at level 2 and three at level 3. Each use returns 20 hours after it's spent, so a daily habit doesn't drift later *(my call)*. It can't be used when storage is full. *(Changed by Noah on 2026-12-29: the pack opens at once instead of going into storage, so full storage doesn't matter. See [its own design](2026-12-29-call-time-forward-design.md).)*
- **Golden Masks.** Each belongs to one Toa and holds all the Great Mask powers, one at a time, as in the original story. You choose which, and can change it. **It takes that power straight to its limit by itself** (Noah's rule): a golden Hau gives the full +10 pack storage, whatever level your Hau is. It looks like the gold version of the chosen mask. Akaku isn't offered until it has a power.
- **Freeing up the others.** When a Golden Mask maxes a power, the game names everyone else still giving it and suggests a change: "Pack storage is at its limit. Gali and Nuju could wear something else." It only suggests, and never changes a mask itself. Choosing a power another Golden Mask already maxes gets the same note.
- **Hidden entries** give a line of story and no gift *(my picks)*: wearing a real Pakari ("It fits as if you'd worn it before"), all 13 characters wearing a mask, and putting your old mask back on.

## Expected pacing

Typical days, from a simulation of 4 packs a day with gifts and Vahi's extra pack, but no other powers. Playing less stretches these.

| Moment | Day |
|---|---|
| All Turaga joined | 4 |
| Vahi | 12 |
| First Turaga at full power | 12 |
| First Toa at full power | 39 |
| All Toa joined | 48 |
| First Golden Mask | 146 |

By day 90 a player has had about 36 gift packs. The longest wait between entries is about 8 days in months 2 and 3 and about 20 days in months 4 to 6. In the second half of the year it grows to nearly three months, which is for later features to fill.

## Checks

- Tests for who can wear what, the power each character gives, the limits on added-up powers, every entry's rule, and the switch for existing players, including stored packs above the new limit.
- Overlapping and repeated requests never double an entry, a gift or a use of time forward.
- `docs/UI.md`, `docs/spec.md`, the README and the tutorial text match the new rules.

## Left to the builder

Database layout and how the live database is changed, API shapes, animation details within `docs/UI.md`, and how the code is split.
