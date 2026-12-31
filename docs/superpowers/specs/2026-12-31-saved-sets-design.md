# Saved sets of masks

**Status:** approved by Noah on 2026-12-31, with every line under "Approved words". The game uses those lines word for word. *(My call)* marks what Claude decided, and Noah approved along with the rest.

Build it: [the plan](../plans/2026-12-31-saved-sets.md).

## Why

Swapping the whole company between a pack speed set and a rarity set is tedious: about 12 changes, one character at a time. This makes it one tap. It serves **Tranquility**, by removing a chore, and **Familiarity**, through the shrine.

## What Noah has decided

- A button at the bottom of Home opens a popup with three places for what the whole company wears.
- The places have **no names or numbers**. You recognize one by your own head in it.
- The others aren't shown in a line. Tapping a set opens it and shows them in a grid.
- The popup shows which set you're wearing now, if any.
- It unlocks after about 30 changes of masks.
- It has a touch of lore.

## What the player sees

**On Home:** "Save or switch masks", a secondary button under the villages. Before it's unlocked it isn't there, and nothing hints at it or counts towards it.

**The popup**, on the shared `<Sheet>`, from the bottom on a phone:

```
 The shrine                                  (x)
 Masks rest here until you call them.

 [ your head ]  Pack timer                    v
 [           ]  4h sooner
 [           ]  ✓ Wearing now

 [ your head ]  Rarity odds                   ^
 [           ]  +100%
 [           ]  (Wear these)
   Tahu    Gali    Lewa   Pohatu  Kopaka  Onua
   Vakama  Nokama  Matau  Onewa   Nuju    Whenua
   Jaller  Maku    Onepu

 [ - - - - - ]  Nothing rests here yet. Change
 [ - - - - - ]  some masks, then come back.
```

- **Closed:** your head, and the one or two powers closest to their limits. They're worked out with today's levels, so a set gets better as its masks do.
- **Open:** a column for each village, Toa above Turaga, then the companions in a row of their own. A place stays empty for a Toa or Turaga who isn't in the set. A missing companion leaves no gap, as on Home. One set is open at a time *(my call)*.
- **Wear these** changes everyone at once. The popup stays open, and the set then says "Wearing now" *(my call)*.
- **Save here** is on every place, but only while what you wear isn't saved in any of them. On a full place it asks first, in the same spot: "Replace this set?" with **Keep it** and **Replace**.
- While what you wear isn't saved, the line at the top is "What everyone wears now isn't saved here yet."

## Rules

- A set holds who wears what, with colors. It holds no copy of a mask: nothing leaves the collection, and saving or replacing a set never costs a mask.
- **Someone who joined after you saved** keeps what they're wearing.
- **If a mask in the set can't be worn** by someone any more, that person keeps what they have on.
- **If someone else has your mask in that color**, the rule from Equip applies: you wear yours in gray if you've found gray, or your old mask otherwise.
- **"Wearing now"** means that wearing the set would change nothing. So the cases above count as wearing it.
- **Less pack storage:** if a switch would cost stored packs, it asks first, as changing one mask does. It asks once, about the end result, never about a step in between.
- Nobody whose arrival hasn't been shown is in the popup, named or counted in the powers.
- All or nothing: if a switch can't be saved, everyone keeps what they had.

## The unlock

- It comes with the **30th change of masks**, for anyone in the company. The game has recorded every change as an `equip` event since the company began, so earlier ones count, and some players get it on their next visit.
- 30 is about two and a half full swaps, or many small ones. It's one number in `lib/constants.ts`.
- Then a short scene plays once over Home, when the sheet or pack is closed. It comes after arrivals, allies and the ferry, and before memories *(my call)*. The button is there once it's over.
- It isn't in the Chronicle *(my call)*: it introduces a tool, and tells nothing about you or anyone you know.

## The lore

| What we say | Supported? |
|---|---|
| Shrines on the island held masks | **Yes, second hand.** The [suva entry](https://thegreatarchives.com/encyclopedia/suva) cites the 2007 *BIONICLE Encyclopedia*. |
| A mask can be called from one | **Yes, second hand.** A Toa could summon a mask from a suva straight onto their face. The same entry cites posts by the author, Greg Farshtey. |
| A small domed shrine in the middle of a village | **Yes, second hand**, for Ta-Koro. The entry cites the *Mask of Light* novel. It doesn't say that every village had one. |
| Three swept shelves inside | **Ours.** |
| It answers you | **Ours, on purpose.** The entry only describes Toa using them. Nobody remarks on it, and it isn't explained. To anyone who doesn't know, the Toa beside you are reason enough. |

The word "suva" isn't used: "shrine" is plain, and the Vahi's story already says it. The books themselves weren't opened, and BIONICLEsector01 refused to be read.

## Approved words

| Where | Draft |
|---|---|
| Button on Home | Save or switch masks |
| Title | The shrine |
| Under it | Masks rest here until you call them. |
| Under it, unsaved | What everyone wears now isn't saved here yet. |
| Empty place | Nothing rests here yet. |
| Empty place, when what you wear is saved | Nothing rests here yet. Change some masks, then come back. |
| Buttons | Wear these · Save here · Keep it · Replace |
| On a set | Wearing now |
| Before replacing | Replace this set? |
| **The scene** | In the middle of the village stands a small round shrine. You've passed it many times. Today, three of its shelves have been swept clean. |

## Sound

One `snap` when a switch is saved, however many masks change. Saving a set, opening one and the scene are silent *(my call)*.

## Approaches

Which look: named stones (Unity, Duty, Destiny) or nameless. Noah tried both in a demo and chose **nameless**.

How it's built:

| Way | Trade-off |
|---|---|
| **The server saves each set and changes everyone in one go** (recommended) | Needs a new table. One question about packs, one save, and it works on every device. |
| The page sends the 12 changes one after another | No new server code, but it can stop halfway, and could ask about packs or lose some at a step in between. |
| Sets kept in the browser | No database change, but they'd be gone on another device or after clearing the browser. |

## For whoever builds it

- **Table:** `SavedSet`, one row for each player and place (0 to 2), with what everyone wears as JSON. It only adds, so the live site keeps working. Its `.sql` file has to be run on the live database before merging, as the README describes.
- Characters this version doesn't know stay in a saved set and are ignored.
- **One pure function** in `lib/company/` turns a set, the company and the masks into what everyone would wear. The server uses it to switch, and the page to say "Wearing now".
- **Switching** runs under the same lock as `wearMask`, and shares its handling of the timer, lost packs and the Pakari memory. Take that out of `wearMask` rather than copying it. Your own mask is given up first and put on last, as no two characters may have the same one, even for a moment.
- It records its own event, not `equip`.
- **Checks:** the pure function, a switch between two sets, each case under Rules, the 29th and 30th change, and a second look at the unlock when it's already saved.
- Update `spec.md`, `UI.md`, and the summaries for home, company and story in the same change.
- The demo Noah tried is kept as [ShrineDemo.tsx.txt](2026-12-31-saved-sets/ShrineDemo.tsx.txt), for its layout.

**Not included:** naming sets, more than three, saving a set for one character, and switching by itself.
