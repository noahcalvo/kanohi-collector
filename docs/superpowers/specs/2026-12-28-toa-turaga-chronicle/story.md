# Story text for step 1

**Status:** draft by Claude. Noah edits and approves it before step 1 ships. The app uses these words exactly.

## Tutorial

**First slide**, new, with no quote above it. The three slides after it stay as they are.

> Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.
>
> Mist hides the rest of the island. Somewhere inside it, someone is calling.

**Approved revision of that slide, for a later release.** Noah approved it on 2026-12-29. The game still shows the words above, and keeps them until this is built.

> Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.
>
> Mist hides the rest of the island. Beyond the reef, a small fishing boat drifts in and out of view.

- **What survives:** the whole first paragraph, and the mist.
- **Why it changes:** the player begins alone, with distant signs of civilization. The feeling of being sought develops gradually afterward.
- **To build it:** change `lib/tutorial/copy.ts` and `tests/tutorialCopy.test.ts` together, then remove the old words here.

**The page about slots.** Keeps its quote, "A Turaga carries wisdom, not strength." The text below it becomes:

> You won't be alone for long. Everyone who joins you wears a mask of their own.
>
> **You** wear any mask.
> **Toa** wear Rares in their color.
> **Turaga** wear Commons in their color.
>
> Find more masks in someone's color, and they'll trust you with their full power.

## Arrivals

Each ends with "Tahu has joined you.", with their name.

**Tahu**
> Smoke on the ridge. A figure in red kneels in the ash, turning a mask over in his hands. "I know this," he says. "I don't know why."

**Gali**
> The tide goes out and doesn't come back. A figure in blue stands where the waves were, holding them still with one hand. "Sorry," she says, and lets go. "I was trying to remember something."

**Lewa**
> Someone laughs above you. A figure in green hangs upside down from a vine, perfectly at ease. "Long sky-fall, quick-stop," he says. "Best part of my day."

**Pohatu**
> A boulder rolls past, then another. A figure in brown jogs after them, waving. "You're the first one who hasn't run away," he says. "Are you lost too?"

**Kopaka**
> There are footprints in the snow, and they circle you twice. A figure in white steps out from behind the ice. "You're no threat," he decides. It seems to disappoint him.

**Onua**
> The ground hums. A hand pushes up through the soil, then a figure in black, blinking at the light. "Forgive me," he says softly. "It's quieter down there."

**Vakama**
> An elder feeds a fire that gives no smoke. The guard at the gate greets you like an old friend, then stops, confused. "Let them in," says the elder. "The stones said someone would come."

**Nokama**
> The village floats, and so do its lights. An elder is reading a wet stone wall with her fingertips, and makes room for you beside her. "You notice things," she says. "Write them down."

**Matau**
> You climb until you can't see the ground. An elder swings down beside you, far too fast for his age. "A slow-walker!" he says, delighted. "We can fix that."

**Onewa**
> Chisels stop as you walk in. An elder turns a lump of rock in his hands, unimpressed with it, then with you. "There's something in there," he says. You're not sure which of you he means.

**Nuju**
> An elder watches the sky through a crack in the ice. He whistles twice and clicks his tongue. You don't know the language. You're almost certain he said you're late.

**Whenua**
> Lamps burn low in the tunnels. An elder walks the shelves, touching each old thing as if it might wake. "Everything is remembered somewhere," he says, and looks at your mask a little too long.

## Full power

**Toa**

- **Tahu:** You ride a board across the lava as if you've done it a hundred times. Tahu stares. "Who taught you that?"
- **Gali:** "The sea trusts you," says Gali. "So do I."
- **Lewa:** "Enough ground-walking," says Lewa. "Tight-hold!" You don't ask to what.
- **Pohatu:** Pohatu kicks a boulder to you. You kick it back. He talks about it for days.
- **Kopaka:** Kopaka walks beside you now, not ahead. He doesn't mention it.
- **Onua:** Onua shows you a tunnel he's shown nobody. He dug it wide enough for two.

**Turaga**

- **Vakama:** "I've seen how this ends," says Vakama. "I'd still walk it with you."
- **Nokama:** Nokama reads the wall aloud. The last line is new. It's about you.
- **Matau:** Matau races you to the top of the tree and lets you win. He'll never admit it.
- **Onewa:** Onewa hands you the rock. It's carved now. It looks like you.
- **Nuju:** Nuju whistles, and this time you understand all of it.
- **Whenua:** Whenua clears a space on the shelf and sets down a label. It's blank, for now.

## Existing players, one scene

> The mist thins, and you see you were never alone. The ones your masks called back have been here all along, waiting for you to look up.

Ends with "12 friends have joined you.", with the real number.

## Not met yet

> Someone is out there in Le-Wahi.

## Small words

| Where | Words |
|---|---|
| Your mask, with nothing else on | Your old mask |
| Its power | It has no power. It's still yours. |
| Favor, a Toa | Red Rares 2 of 3 |
| Favor, a Turaga | Orange Commons 4 of 6 |
| Favor reached | Full power |
| Equipping | Who wears it? |
| A color someone else wears | Tahu is wearing the red one. |
| The same, before you've met them | Someone is already wearing the red one. |
| Tahu takes the red mask you wear | You'll wear yours in gray. |
| A power at its limit | Pack storage is already at its limit, thanks to Tahu and Gali. |
| Taking a mask off | Put your old mask back on |
