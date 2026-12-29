# Kanohi Collector · Narrative notebook

**29 December 2026 · Spoilers for the creative team.** Phase 1 mapped against `origin/main` at `273a97e`, including PR #18. The protagonist’s motivation is settled. The tutorial sequence is approved. Later story events remain open. Noah directs and approves the writing. This is a working document only. No authorization to change the game.

## Approved direction from Noah

Read [Identity](../../../IDENTITY.md) first. The decisions below supersede the first-gold transformation in the [Chronicle design](../2026-12-28-toa-turaga-chronicle-design.md). The [six stages](../2026-12-29-emotional-journey-proposal.md) guide the writing. Their triggers are still open. No visible chapters, login requirements, deadlines or penalties for being away.

- The unnamed Matoran is Takua. Never print that name in player-facing material, even after the reveal. Fans should be able to work it out. Let recollections be whole experiences with people, places and feelings. No interrupted introductions to hide a name.
- The faded blue Pakari is who you were. You wake alone. The island gradually shows that it remembers you.
- Nokama recognizes curiosity and teaches you to be the Chronicler. Before the Vahi, you record the present. The Vahi helps you recover your past. The Avohkii transforms you into Takanuva and you begin writing the future.
- Transformation is the climax. Belonging is the resolution. The island goes on. Aim for two to three months as a Matoran with roughly ten enjoyable minutes available a day. A short visit is complete in itself.

### Tutorial approval · 29 December 2026

**Approved verbatim.** All four prologue slides and their staging, the full beach audio plan, all four beach passages, the five-mask passage and selection instructions, all six existing starter Toa arrivals, and the starter pack introduction and sequence. Preserve the reading copy below. Implementation requires a separate step.

**Approved behavior.** Remove “More than armor”. Hide rarity throughout starter selection and show it at the pack reveal. Move the optional guest account invitation to Home. Teach mechanics in context with dismissible lessons, persistent history and no competing prompts. Leave the Chronicle to its existing bylines.

**Open.** The transition through the mist, shorter game benefits and the six lessons’ wording are drafts. See [Nokama and the first crossing](#nokama-and-the-first-crossing) for Noah’s subsequent direction on the title. Track the discovery bonus separately in [engineering issue #19](https://github.com/noahcalvo/kanohi-collector/issues/19).

### Approved · the first Toa’s name

For all six starter choices, name the Kanohi in the picker and preview. Withhold the Toa’s name until they emerge from the mist. Let the player recognize the mask for themselves. The first explicit introduction is the existing “[Name] has joined you.” line after the encounter.

### Approved character direction · 29 December

Noah approved the following characterization. This is editorial guidance, never a speech for the player.

> Perhaps our protagonist enjoys being noticed. They're mischievous, occasionally boastful, curious and delighted by their own discoveries.
>
> What makes them uncomfortable is being relied upon.
>
> They'll instinctively help someone in trouble. But accepting that people might actually need them means accepting responsibility.

**Keep · Matatu 5**

> You lift a pebble without touching it. You tell everyone. They ask to see the pebble.

**Keep · Matatu 8**

> A boat slips its rope in the night. You hold it from the shore until morning, and never mention it.

These are the reference pair for the protagonist. The joy in showing off is real. So is the willingness to stay all night. Neither entry is a prerequisite for the main plot.

<a name="before-the-beach--noahs-proposal-pending-review"></a>

## Before the beach · approved prologue

Noah’s 29 December edit. The four text blocks below are the reading copy. The numbers, staging and source notes are editorial only. These slides precede the approved beach opening. No game changes in this pass.

### 1 · The toy

> In 2001, LEGO introduced BIONICLE. Its story would span comics, games, books and films.
>
> For some, it began with the rattle of a plastic canister.

### 2 · The island

> In the time before time...
>
> The Great Spirit Mata Nui watched over a people known as the Matoran. In his honor, they gave their island his name.
>
> But his brother, Makuta, grew jealous and cast him into a deep sleep.

### 3 · The promise

> For a thousand years, the Matoran waited.
>
> The Turaga, elders of the six villages, spoke of a prophecy. Six heroes would come from across the sea to awaken the Great Spirit.
>
> They called them Toa.

### 4 · The shore

> One by one, six canisters washed ashore.
>
> The Toa set out across the island in search of the Kanohi, the Masks of Power.
>
> The tide came in again.

### Staging and dependencies · approved

- **EXISTING · text.** Start collecting opens the first deck. No previous knowledge required. Slide 1 introduces the toy. Advance to the legend on slide 2, then the prophecy on slide 3 and its fulfillment on slide 4. These replace the historical and legendary interludes after the beach. Keep the first mask preview brief. Teach the remaining rules as they become relevant on the dashboard.
- **EXTENSION · all four black slides.** Set the white text directly on pure black. Give it generous margins and space between paragraphs. Omit the white card, decorative borders, progress dots, heading and subheading, including the tutorial label. Use quiet navigation. No forced delays. The black treatment ends at the beach and is a deliberate exception to [UI.md](../../../UI.md).
- **EXTENSION · navigation.** Keep Back and Continue understated, with generous tap targets and visible keyboard focus. Retain tap, swipe, keyboard access and screen-reader position. Every transition can be advanced immediately. Reduced motion uses a direct cut.
- **EXTENSION · slide 2.** “In the time before time...” appears alone in white against pure black. The first advance during its reveal brings up the remaining paragraphs immediately on that same slide. It must never skip those paragraphs or require waiting. Preserve accessible navigation during the isolated line.
- **EXTENSION · handoff.** After “The tide came in again.” advance to the usual pale background and the approved “Salt. Sand.” passage. No intervening title, prompt or seventh canister. The Toa are already on their way. The beach belongs to the player.

### Editorial record

- **Polish · 1.** Keep the rattle. “For some,” leaves room for people who came to BIONICLE another way.
- **Rework · 2–3.** The familiar opening stands alone. The island takes its name from the Great Spirit, and the long wait gives the prophecy weight.
- **Keep · 4.** The canisters from the toy shelf wash ashore. Copy unchanged.
- [Previous draft and original tutorial bodies](https://github.com/noahcalvo/kanohi-collector/blob/c5a9989f5360b0bdcbc662cc55b60a6a62035970/docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/narrative-working.md#before-the-beach--noahs-proposal-pending-review). [Current tutorial](../../../../lib/tutorial/copy.ts#L27-L45).
- The first five words of slide 2 open [“The Legend of Mata Nui” in *Tale of the Toa*](https://wallofhistory.com/read/thelegendofmatanui/). The ellipsis is Noah’s pause. The rest is our retelling of the early legend, including the way it describes Makuta as a brother. [*Dark Destiny*, chapter 9](https://wallofhistory.com/read/bioniclelegends2darkdestiny/chapternine/) gives the thousand years at sea.

- Save the elements for the six regions and the friends who embody them. The player needn't remember a list before meeting anyone.
- The [current slideshow](../../../../app/tutorial/components/TutorialSlideshow.tsx) shares one header, card and footer treatment. A prologue-specific presentation can reuse its navigation and slide state. No new route or saved progress field needed.
- This is a brief history of how the franchise began and how the island legend opens. Later eras and the ending would give away discoveries. The canister rattle and the returning tide are newly written sensory details. The precise timing of the tide is our own.
- Sources for review are [LEGO's retrospective on the toys and their stories](https://www.lego.com/en-us/themes/retired/lego-bionicle), [the original packaging concept](https://files.maskofdestiny.com/marketing/storyselling/TheBionicleStory.pdf#page=13), [the legend and the canisters in the game manual](https://files.maskofdestiny.com/gms/console/Manuals/BIONICLE%20PC.pdf#page=7) and [the 2001 comic on the elders and the search for the masks](https://files.maskofdestiny.com/story/comics/bionicle/2001/BIONICLE%20Comic_Issue%202.pdf#page=2).

### Beach audio · approved in full

**EXTENSION.** Keep all four black slides silent, including “The tide came in again.” Trigger the first soft wash of surf when “Salt.” first appears on the pale beach slide. The player needs no prior audio cue. Never hold the text for audio, change a saved preference or introduce a sound prompt.

**Current behavior.** [AppAudio](../../../../app/components/AppAudio.tsx) wakes enabled audio on taps and key presses across the app. [Music](../../../../app/lib/ambient/player.ts) defaults off. [Sound effects](../../../../app/lib/sound/player.ts) default on. The ongoing [ocean and wind](../../../../app/lib/ambient/island.ts) share a mix with the instruments. Simply starting that mix would start music too.

**Approved behavior.** Let the first wave be the first sound of the player's own story. Use the same surf texture for both cases.

| Already enabled at the beach | Approved experience |
|---|---|
| Music, with or without effects | Hold the island mix through the prologue. Bring in the ocean at the beach, then let the instruments join gradually. Avoid a second wave effect. |
| Sound effects only | Play one soft wave as the beach appears. It recedes into silence. No ongoing ambience or music. |
| Neither, or audio unavailable | Stay silent. The text and timing are identical. |

Reuse the existing wave generation and separate its start from the instrumental layers for this transition. On Back, silence the prologue again. Do not stack waves, restart the cue on refocus or play a late cue over a later slide. Resume the usual audio behavior when the player leaves the tutorial.

## Approved beach opening · awaiting implementation

**Polish · first beach slide, step 5.** Preserve the physical comedy of the slipping mask, the doubt about owning it and the mist. The voice calling out implies someone is looking for you too soon. The fishing boat lets the island go about its business. [Original and approval record](story.md#tutorial).

**Live**

> Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.
>
> Mist hides the rest of the island. Somewhere inside it, someone is calling.

**Approved**

> Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.
>
> Mist hides the rest of the island. Beyond the reef, a small fishing boat drifts in and out of view.

### Slide 6 · Skipping stones

**6 · Skipping stones · EXISTING · approved.** Advance from the beach. The player has seen the reef. Nobody is close enough to admire the throw. The original gives returning fans a date to place their childhood in. The jump to corporate history cuts short the first moment of solitude. The black slides above now carry the history.

**Original body**

> BIONICLE launched in 2001, saving the LEGO Group from financial ruin.

**Approved · Keep verbatim**

> The first stone sinks. The second skips twice.
>
> The third skips eleven times, all the way out to the reef.
>
> You turn to see who saw.

### Slide 7 · Following the shells

**7 · Following the shells · EXISTING · approved.** Advance from the throw. The player is still at the water's edge. The original promises an island worth staying on. Give us one particular stretch of it, with the village still out of reach.

**Original body**

> The story told of an island paradise.

**Approved · Keep verbatim**

> The water is warm around your ankles. Far up the beach, a line of white shells winds out of the sea and into the trees.
>
> Each shell has a little hole drilled through it.

### Slide 8 · Discovering the six Kanohi

**8 · The masks · EXISTING · approved.** Advance from the shells. Introduce the collectible and the people it belongs to. Preserve the distinction between the island’s protectors and elders. The chosen Toa can come from any region. No name or preferred starter here.

**Original body**

> Elemental warriors called Toa washed onto the shore, sent to protect the island from evil.
>
> Turaga, the elders of the island clans, knew their arrival was destined.

**Approved · Keep verbatim**

> Just inside the trees, six masks rest in the crook of an enormous root. Someone has been very careful to keep them out of the rain.
>
> Kanohi. You know the word for them.

[Arrivals and trust](story.md) and [mask entries and crab](story-chronicle.md) remain intact.

## What a player can experience on main

The game saves 93 collection milestones. **86 can be read** after any pending scenes clear. The other seven are silent. The following describes the current experience only.

| Trigger | What reaches the player | Ordering and dependencies |
|---|---|---|
| Start collecting on the splash page | Red Hau leads into two decks of four tutorial slides. The beach is text. The next slide moves into real-world franchise history. | Home also offers Start or Resume alongside the pack controls. A player with a session can collect before finishing. Review mode grants nothing. |
| Claim one of six Great Masks | The confirmation names its original bearer. Its original color guarantees that Toa, who wears it in a full-screen arrival before the starter pack. | The player keeps wearing the old mask. Any of six Toa can be first. The starter and Collection details can name bearers before their meeting. |
| Open the two-Common starter pack | After closing it, zero to two Turaga can arrive. Both masks can be gray. | No Vahi in this pack. The first regular pack can contain it. |
| First wearable Rare or Common in someone's color | A Toa or Turaga steps out of mist. Eyes, text, then name. Vacant places on Home stay misty. | The color matters. A red Miru brings Tahu. Arrivals wait for the pack dialog to close. Several may queue. Skip can clear the whole arrival queue. |
| First periwinkle Common | Nokama makes room at the wall and asks you to write. Her arrival or group scene gives the title immediately. | Before this, the Chronicle already records events. Clearing her scene changes its byline and the player's character card. No writing action exists. |
| Three different Rares for one Toa or six Commons for one Turaga in their color | A short full-power card on Home after arrivals. Continue clears it for the Chronicle and lets the next card or crab appear. | A Toa's own mask can give full mechanical power immediately. It does not trigger the friendship line early. |
| Find all six Commons or Rares, six wearable colors of one mask, or a designated level | Two discoveries, 12 color entries, 48 mastery entries. Dated prose with current art in the Chronicle, newest first. Up to three nearby goals. | Common levels 5, 6, 7, 8, 10 and Rare levels 2, 3, 5. Each has its own order within a mask. Colors and other masks can come at any time. No equip or reading requirement. |
| Any of those 62 entries | A gift waits on Home, oldest first. The first crab greeting is unique. Eleven later lines cycle by gifts opened. | The gift is saved. The greeting is outside the Chronicle. Open next can bypass intervening greetings. Never rely on one for essential exposition. |
| Equip or remove a mask | A saved equip snaps onto the head. Taking yours off restores the old Pakari. A worn Akaku can show shapes in a timer pack, sometimes with a line from Kopaka. | Putting the old mask back on, trying a regular Pakari and dressing the whole company have no story triggers today. Seeing a mask in a look is not owning it. |

### The two meanings currently assigned to gold

- Owning Vahi, the sole Mythic, raises the player's power share from half to full even when wearing another mask. Its own equip power is unavailable. There is no memory scene or extra pack action.
- Six different Rares in **one Toa's color** save `golden:<toa>`. One Rare in six colors earns a different, readable color entry. Golden powers, art in play and scenes are still plans.
- Either Vahi or the first Golden milestone saves `light`. Neither condition changes the player's head, name or story. The Chronicle filters out all seven keys and the scene queue ignores them. A saved `light` proves neither Vahi ownership nor transformation.
- Existing saves can have undated entries. Several old arrivals share a gathering, and old full-power prose goes to the Chronicle. An earned entry, a dismissed scene and a line someone actually read are different things. Skip also counts as seen.

Evidence in [tutorial](../../../../lib/tutorial/copy.ts), [draws](../../../../lib/draw.ts), [pack flow](../../../../lib/engine.ts), [company](../../../../lib/company/rules.ts), [entries](../../../../lib/story/entries.ts), [sync](../../../../lib/story/sync.ts), [scenes](../../../../lib/story/scenes.ts), [Chronicle](../../../../lib/story/chronicle.ts), [Home](../../../../app/components/HomeClient.tsx), [scene handling](../../../../app/hooks/useScenes.ts) and [reading view](../../../../app/chronicle/components/ChronicleClient.tsx).

## Pacing check · estimates, not live telemetry

I modeled 1,800 seeded 90-day collections at each visit frequency, paired across schedules. Each of the six starters was used equally. Players completed the tutorial, kept everyone's starting equipment, opened all available regular packs and took gifts immediately. The model used the current draw, color, power, leveling, timer and entry rules with the default six-hour pack rate, including storage, pity and better gifts. No Akaku swaps, manual optimization or proposed extra Vahi packs. Visits were 24 or 12 hours apart. Results describe eligibility, not what anyone read. A day is a simulation unit, never a proposed gate.

| Moment | One visit a day | Two visits a day |
|---|---:|---:|
| Nokama arrives, median day | 2 | 2 |
| Vahi, median day | 17 | 14 |
| Nokama's full power, median day | 22 | 18 |
| First Toa friendship card, median day | 43 | 37 |
| Third distinct Toa friendship card, median day | 70 | 63 |
| Reached a Golden milestone by day 90 | 9.7% | 14.6% |
| Days with any new readable milestone, median out of 90 | 37 | 38 |

- Roughly 11% met Nokama in the starter pack and 40% met no elder there. In 6% of runs, `light` was saved in a pack before Nokama's. In 85% it preceded the first Toa friendship card. Around 62% found Vahi before Nokama's full power. Tying the first memory to her full power could leave a new Vahi silent for weeks.
- The third Toa card is a promising timing reference. By day 90, 82% and 91% respectively reached it. In the once-daily model its 10th percentile was day 49. It cannot promise a date. Test an alternate route for uneven color luck and the combined memory requirements before settling a threshold.
- Only 14% of once-daily runs reached Kaukau 3 by day 90. The most memorable writing may arrive long after the climax. The current cadence alone cannot establish ten enjoyable minutes every day. Check actual visit length separately. Preserve days when nothing extraordinary happens.

## Phase 2 · proposal for Noah, unapproved

The earlier idea that the Chronicler primarily needs to give himself credit is retired. The dramatic question now is whether he will let somebody count on him. Preserve the pleasure of being admired, even after the transformation.

**EXISTING** means the same event can carry the beat with content alone. **EXTENSION** changes triggers, presentation or conditional prose in an existing system. **NEW FEATURE** adds a mechanic, distinct interaction or new persistent state. No part of this proposal is approved for implementation.

| Stage and support | Trigger and place | What the player encounters | What must already be known |
|---|---|---|---|
| I · Awakening · EXISTING | First beach slide after the prologue | Approved fishing boat opening above. Claiming a Great Mask brings another stranger to share the island with. | Nothing. Each possible first Toa has to work alone. |
| II · Familiar faces · EXISTING | Vakama or Whenua arrives in mist, or the first gift waits on Home | The guard greets you like an old friend, Whenua studies your mask, the delighted crab drops a pack on your foot. Keep the live passages. | No assumed order. A person or a crab may recognize you well after Nokama arrives. |
| III · The Chronicler · EXTENSION | Nokama’s arrival, two ferry cards on Home, the Chronicle and the player’s character card | Nokama asks for a drawing. You decline to promise anything, then arrive before the first passenger. The title follows the second passage. | Meet Nokama, then see the request before the first crossing. Her full-power line about the wall is independent. No Vahi or friendship requirement. |

| IV · Remembering · EXTENSION | Once Vahi is owned and Nokama's scene has cleared, offer a first memory through a Home card and save it in the Chronicle. For the race below, also require Vakama's arrival and a first crab gift opened. | The guard remembers the lengths you went to for a friend. Sample below. Other fragments can follow existing discoveries and friendships, each about a person already introduced. | Establish the guard and crab in the memory itself too. If either is missing, use a different eligible memory first. A lucky early Vahi needs an immediate sign of recognition even if the fuller recollection waits. |
| V · The Light · NEW FEATURE | After a small sequence of memories and enough friendship moments, test the third distinct Toa full-power card as a pacing reference. Once the preceding cards have cleared, use a separate Home scene. | The Chronicler tries to work out whose mask this is, as the player has done for other masks. This time it fits them. The Avohkii transforms them. The name Takanuva comes after the change. | The player knows the job, has remembered showing up for a friend and has seen a mask bring someone to them. No specific Toa, late mastery entry, Golden Mask or past equip action required. |
| VI · Home · EXTENSION | First subsequent ordinary pack closed after the reveal and the guard's introduction, or the next such pack if the two come in reverse order. Quiet Chronicle entry. | The first dated plan with a friend, below. The collecting loop, visits and friendships continue. | The change has happened. The guard is familiar. The line works even if the player never saw the boat. No real appointment or time limit. |

**Why the change might matter.** The game has spent months asking who should wear each mask. In the Light scene, let the Chronicler go down the familiar list of friends even after they suspect whose mask it is. Taking it up means accepting that people will count on them. The interface already asks “Who wears it?” when equipping. Using that phrase in the scene costs less than building a special choice screen. Nobody should have to guess the right answer or actually have opened the equip menu.

**Order exceptions · EXTENSION.** If Vahi arrives before Nokama, its first Home card can give a small recollection of the old mask slipping even when it was new. It needs only the old mask, which the player already wears by default. After Nokama, if neither guard nor crab is available, recall the feel of the wet wall beneath your fingers from an earlier visit. Use the same card and Chronicle format. A player with an old save and no remaining unlocks can receive the race at Home once its conditions are met, then further memories on later visits. After the reveal, if even opening another pack is unnecessary, let the first return Home with the guard known carry the fishing entry instead. Keep the new entries readable even after a skip.

### Earlier sketches for discussion only

**A Vahi recollection · the race**

> You remember telling the guard how the crab won her first race. He listened all the way through.
>
> "You left out the part where you got off and pushed."

**Home · a first line about tomorrow**

> Tomorrow the guard and I are going fishing.

The switch to first person would be a deliberate exception for a line visibly written by the player. Keep second person around it. No player text input. No real-world day check. Neither draft is a quotation from another work.

## Opening pass · the beach to the first meeting

### Onboarding sequence · 29 December

**Approved sequence.** The first eight slides tell the story. The next five steps are actions and encounters. Go from the root directly to the choice. Remove all four “More than armor” slides. The first rarity label appears when the starter pack opens.

| Step | Trigger and experience | Support |
|---|---|---|
| 1–4 | Start collecting. Black prologue, from the plastic canister to the returning tide. | EXISTING copy, EXTENSION presentation |
| 5 | Advance to the pale beach. Wake up in the old mask. | EXISTING copy, EXTENSION transition and surf per audio settings |
| 6 | Continue. Skip stones and look for an audience. | EXISTING |
| 7 | Continue. Follow the shells inland. | EXISTING |
| 8 | Continue. Find the six Kanohi at the root. | EXISTING |
| 9 | Continue directly to the picker. Preview a mask without naming its Toa or showing rarity, then choose one. | EXISTING choice, EXTENSION preview |
| 10 | Confirm. Meet the Toa who wears that mask. | EXISTING |
| 11 | Continue after the arrival. Open the starter pack and see rarity on reveal. | EXISTING |
| 12 | Close the pack. Meet zero, one or two Turaga. | EXISTING |
| 13 | Finish the last arrival, if any. Enter Home. | EXISTING for signed-in players, EXTENSION for guests |

**Implementation recommendation · EXTENSION.** Reuse the two four-slide decks as prologue and beach. The existing saved step IDs can stay in place even though the second deck changes purpose. No ninth interstitial, no extra reward, no forced trip through Collection. A player already at the second deck when this changes may have read the old opening. Let them continue without resetting rewards. Preserve direct resume at mask selection and pack opening. Review mode stays non-granting. See [tutorial progression](../../../../lib/tutorial/stepEngine.ts) and [guest flow](../../../../lib/tutorial/service.ts).

### Beach slides

**5 · The beach · EXISTING · approved.** First personal moment after the prologue. No required knowledge. Use the two approved paragraphs above without a quotation or illustration.

**6 · Skipping stones · EXISTING · approved.** Use the [approved passage](#slide-6--skipping-stones) unchanged.

**7 · Following the shells · EXISTING · approved.** Use the [approved passage](#slide-7--following-the-shells) unchanged.

**8 · The masks · EXISTING · approved.** Use the [approved passage](#slide-8--discovering-the-six-kanohi) unchanged.

**EXTENSION · handoff to step 9.** Replace the live **Learn about mask powers** button with the same quiet **Continue** used on the preceding beach slides. Move straight to the six masks. No intervening explanation. The shells and root are scenery in the writing. The choice grants one mask.

### 9 · Choose your first Kanohi

**Approved selection copy · Keep verbatim.** Keep the joke above the six selectable masks. It is the first moment the player can act on the Matoran's curiosity. Give it room. Follow it with the short instruction and its consequence on the same screen.

> You try to pick up all six. For a moment, you have a very good hold on five.
>
> **Choose your first Kanohi.**
>
> *Its Toa will join you.*

**Rework · EXISTING copy.** The current picker says “Choose your starter mask” and “Claim a Great Mask”. It makes the choice clear, but repeats the instruction and breaks away from the root. The passage above carries the story into the choice. “First” means the first mask the player chooses for the collection. Keep the faded blue mask on the player.

**EXTENSION · preview before commitment.** The [existing picker](../../../../app/tutorial/components/ClaimGreatMaskSection.tsx) already opens a confirmation dialog with art, a name, a Rare badge, an original bearer and a combined description. Keep the art, mask name and reversible preview. Separate the power in the legend from the benefit in the game. Remove the original-bearer row for all six choices, including in the accessible text. Hide rarity in both the picker and preview, including accessible labels. Leave **Close** and **Pick this mask** available. Only the latter grants it. A preview never equips the player or starts an arrival.

**Preview writing · open for review.** The current descriptions identify each power, but language like “with protodermis gain boost” makes the player decode what changes. Keep the canonical power on its own line. Use one short, concrete benefit underneath. Save exact percentages and rules for the detailed view. [Earlier preview draft](https://github.com/noahcalvo/kanohi-collector/blob/160a95d5521dd90e244644d9fdd03227bcce74c8/docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/narrative-working.md#9--choose-your-first-kanohi).

Read each row as artwork and name, then the power and a plain statement of the starter benefit. The source descriptions are preserved here for comparison. The canonical names follow [The Official Guide to BIONICLE, Kanohi Masks of Power](https://files.maskofdestiny.com/story/books/guides/The%20Official%20Guide%20to%20Bionicle.pdf#page=8). The game benefits assume a new collection and that the arriving Toa wears their own Great Mask. They are game rules, separate from the legend.

| Mask | Original description | Power in the legend | Proposed benefit in the game |
|---|---|---|---|
| Hau | Great Mask of Shielding allowing larger storage of packs | Great Mask of Shielding | You can store one extra pack. |
| Kaukau | Great Mask of Water Breathing with discovery boost | Great Mask of Water Breathing | A duplicate can turn into a new mask. |
| Miru | Great Mask of Levitation with protodermis gain boost | Great Mask of Levitation | Duplicates give you more protodermis. |
| Kakama | Great Mask of Speed with cooldown reduction | Great Mask of Speed | Packs arrive sooner. |
| Akaku | Great Mask of X-Ray Vision, showing what some packs hold. | Great Mask of X-Ray Vision | Sometimes you can peek inside a pack and swap it. |
| Pakari | Great Mask of Strength empowering improved rarity odds. | Great Mask of Strength | Harder-to-find masks turn up more often. |

**Kaukau · hold for engineering review.** This draft describes the intended duplicate rule. The current reroll can lose a new mask. Confirm behavior before approving copy. [Issue #19](https://github.com/noahcalvo/kanohi-collector/issues/19) tracks the investigation separately from narrative work.

The Miru increases protodermis from duplicates. The Kakama speeds up the pack timer. The Akaku can inspect timer packs only. The Pakari increases Rare and Mythic odds. Keep those terms and exact figures in the detailed game UI. Check [mask data](../../../../lib/staticData.ts), [power shares](../../../../lib/company/rules.ts) and [draws](../../../../lib/draw.ts) if balancing changes.

### 10 · The first friend

**EXTENSION · open question for the mist.** After confirming a starter, the player has just left the sheltered root. The existing arrivals can begin somewhere quite different, especially Kopaka’s snow and ice. Consider one line as the mist gathers, before the first encounter text. Use the existing arrival, with no extra screen, Continue button or forced pause. Keep the line out of subsequent arrivals. Preserve the reading order with reduced motion and assistive technology.

**Noah’s candidate · unapproved**

> You follow a path you don't remember knowing.

The path could explain the change of place and let the player’s feet remember the island just after they remembered the word Kanohi. Decide whether that second hint belongs here. Keep the six encounters intact either way.

**EXISTING · approved · Keep all six arrivals verbatim.** The confirmation grants the original color and brings its Toa. The player still wears the old mask. The mist parts, the encounter plays, then the game names the friend. No previous meeting required.

**EXTENSION · reveal timing.** The [arrival dialog](../../../../app/components/SceneQueue.tsx) uses the joined line as its accessible label from the start. Use a neutral label until the introduction, then announce the name once. Keep the same reading order when motion is reduced or the player skips the animation. If an arrival is pending after an interruption, check that the Collection’s original-bearer field cannot introduce the Toa early.

| Pick | First arrival, verbatim from [the existing story](story.md#arrivals) | What to protect |
|---|---|---|
| Hau | Smoke on the ridge. A figure in red kneels in the ash, turning a mask over in his hands. "I know this," he says. "I don't know why." | The two of you have the same problem. |
| Kaukau | The tide goes out and doesn't come back. A figure in blue stands where the waves were, holding them still with one hand. "Sorry," she says, and lets go. "I was trying to remember something." | An extraordinary power and an ordinary apology. |
| Miru | Someone laughs above you. A figure in green hangs upside down from a vine, perfectly at ease. "Long sky-fall, quick-stop," he says. "Best part of my day." | The delight of meeting someone who is already having fun. |
| Kakama | A boulder rolls past, then another. A figure in brown jogs after them, waving. "You're the first one who hasn't run away," he says. "Are you lost too?" | “Too” makes an equal of the stranger. |
| Akaku | There are footprints in the snow, and they circle you twice. A figure in white steps out from behind the ice. "You're no threat," he decides. It seems to disappoint him. | Brief scrutiny and a wonderfully poor welcome. |
| Pakari | The ground hums. A hand pushes up through the soil, then a figure in black, blinking at the light. "Forgive me," he says softly. "It's quieter down there." | A gentle first voice, and a reason to wonder what's underneath. |

### 11–13 · First pack, company and Home

**11 · EXISTING · approved verbatim.** After the Toa scene, keep “Open your first pack” and “Open pack”. The original “Your first pack holds two common masks.” gives a clear expectation but introduces a classification before it helps. Use “There are two masks inside.” No selection or equipment lesson here.

**11 · EXISTING · approved reveal.** Show rarity when the starter pack opens. Keep “Common” on the reveal and summary and in assistive announcements. Preserve both mask names, colors, accurate gains and saved results. No extra lesson or change to odds.

**12 · EXISTING · Keep.** On closing the pack, show the accompanying Turaga in the existing arrival sequence. Two gray masks can bring nobody. Two matching colors can bring the same elder only once. If no one arrives, go straight on. No empty scene. For a new player, Nokama’s arrival opens the middle byline. See the separate ferry proposal below for the title.

**13 · EXTENSION for guests.** When the pack closes and the last pending arrival clears, go to Home. Signed-in players already do this. Guests currently see “Create an account?” with “Not now”. Use the existing optional invitation on Home. Remove the tutorial account prompt. Keep the invitation quiet when a lesson or story moment has priority. Keep guest progress, the sign-up path and interrupted saves intact. A returning guest already at the account prompt must still be able to finish without collecting twice.

### First lessons on the dashboard

**Approved behavior · draft wording.** Each lesson belongs next to the thing the player is already doing. Show it once, let it be dismissed and never cover the page or require a response. The copy below is a draft. The six moments can happen in any order. Only one prompt may be active at a time.

**EXTENSION · placement. NEW FEATURE · remembering six independent lessons.** The existing [Collection prompt](../../../../app/components/BottomNav.tsx) uses a first-completion URL and session storage. It says “View your collection to equip your new masks!” and disappears on navigation. Keep its invitation to explore, but retire the automatic callout so it never competes with the pack tip. Durable, per-player tip history is new under the project's storage definition. History must persist across visits.

| First relevant event | Place and prior knowledge | Proposed player-facing words |
|---|---|---|
| Home becomes visible after onboarding | Beside the live pack timer. The first pack has already been opened. | Packs arrive even while you’re away. You have room for {capacity} packs. |
| First visit to Collection with a mask | Above the first owned mask. No equip experience required. | A mask’s power helps your whole company while someone wears it. |
| First opening of “Who wears it?” | Above the eligible wearers before a choice. No previous assignment needed. | Choose who wears this mask. You can change your mind later. |
| First new wearable color from a pack outside the tutorial | Beside the revealed color, once visible. No character name or promised arrival. | A new color can bring someone to your company. Toa wear Rares in their color. Turaga wear Commons in theirs. |
| First duplicate outside the tutorial | Beside the actual protodermis gain. No level-up required. | Finding a mask again gives it protodermis. Fill the bar to raise its level. |
| First friendship milestone displayed | After the personal line on the Home full-power card, when the friend is known. | You’ve earned {name}’s trust. Every mask they can wear now gives full power. |

**EXISTING · Keep both current Chronicle bylines.** No Chronicle lesson or history flag. The [three bylines](#three-byline-states) below add one intermediate line and change when the last one appears. That is an **EXTENSION** to the story.

**Keep explanations accurate.** Read capacity from the live pack status, since a starter Hau changes it. Show the equip tip on the character card instead if the player starts there, using “Choose a mask for this character. You can change it later.” Keep the existing power preview and storage warnings. On the player's own card the equivalent is “You can wear any mask you’ve collected.” Provide the basic color and trust rule beside the existing favor count so players can learn it before reaching full power. A Toa's own Great Mask already gives full power. The milestone extends it to the other masks.

**No pileups.** Give the story priority. Never place a tip over a reveal, character arrival or the words of a friend. Show at most one tip at a time. A duplicate that also adds a color can teach color first and leave leveling for the next relevant duplicate. When the starter pack contains a color or duplicate, keep its outcome and save the lesson for the next matching dashboard context. An Akaku look alone earns no color tip. No tips in tutorial review. No alerts or extra sounds. A skipped tip never blocks anything.

**Persistent history approved · implementation details for review.** Remember a tip only when it has actually been presented, never on prefetch or while hidden. Dismissal removes it immediately. For cross-device consistency carry the record through guest upgrade. Avoid showing experienced players a backlog on rollout. Keep ordinary instructions available in place even after tips disappear. No change to masks, timers, gifts or story milestones.

**Where the old lessons go.** The [retired “More than armor” draft and original text](https://github.com/noahcalvo/kanohi-collector/blob/7cfc8029b8309747253ec04c34a2f51453b8a3c0/docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/narrative-working.md#more-than-armor) remain available for comparison. The Hau example goes in its preview, powers in Collection, wearers in the picker, color and trust beside the relevant masks and friends. The five-mask joke moves to the choice itself. The old quotations stay in the editorial record for separate source review.

### Nokama and the first crossing

**Noah’s direction · 29 December.** Move the appointment from Nokama’s arrival to the conclusion of the second ferry entry. Give the title a quiet visual moment of its own beneath the passage. Let the Chronicle acknowledge the interval between being asked and accepting the role. Noah’s proposed dialogue and middle byline appear below for review. The trigger details and exact appearance of the effect remain recommendations. Implementation is separate.

**EXISTING · Keep · first periwinkle Common.** After the pack closes, her arrival text appears before the name in the scene.

> The village floats, and so do its lights. An elder is reading a wet stone wall with her fingertips, and makes room for you beside her. "You notice things," she says. "Write them down."

**Polish · the request.** Keep the six drawings, the sideways glance and the evasive reply. The original could be an invitation to practice. Noah’s revision gives Nokama a reason to ask for one particular drawing. The player knows who will miss the crossing.

**Earlier ferry draft**

> "Will you do it again tomorrow?"

**Noah’s revision · “The ferry”**

**EXTENSION · a new Home card and Chronicle entry.** After Nokama's introduction has cleared, use the next regular pack the player closes on Home, after any waiting arrivals and full-power cards. Require no specific second character or color, no time away and no trip to another screen. The player only needs to know Nokama. The ferry and its passengers are introduced here. No new sound or special gift.

> You've drawn the little ferry six times, once for each trip across the bay. Nokama turns the page sideways to get a better look at the passengers.
>
> "I'll be away tomorrow," she says. "Will you draw the first crossing for me?"
>
> "I might be somewhere else tomorrow."

**EXTENSION · a second Home card and Chronicle entry, “The first ferry”.** On a subsequent ordinary pack close after the ferry card clears, even during the same real day. The fictional crossing continues at its own pace. Repeat the ferry and the drawing so the passage stands on its own after a break.

> In the morning, the little ferry is still tied up at the landing.
>
> By the time the first passenger arrives, you've drawn the ferryman asleep, his breakfast going cold, and the bird that's been helping itself.

---

*You're the Chronicler now.*

**Keep · the morning passage and the existing title line.** The empty landing answers Nokama’s question. The player got there early enough to draw the bird. Leave the last sentence to the bird and set the appointment apart, as above. Keep it in the game’s voice. Nokama is away.

**EXTENSION · proposed presentation on Home.** Leave a little space below the passage. A fine blue rule catches the light once, like the first light on the bay. The centered italic title fades in beneath it and stays still. Keep the text fully legible. Use the existing Continue control and let the player proceed immediately. No extra tap, sound or competing prompt. With reduced motion, show the finished composition at once. Read the title once, after the passage, for assistive technology.

**Approved · EXTENSION · rereading the Chronicle.** Keep the divider and *You're the Chronicler now.* permanently beneath the saved second ferry entry for players who earn the title here. Play the visual effect only on the first presentation on Home. On every reread, the divider and title are already in place and still.

#### Three byline states

**EXTENSION · Chronicle and character card.** Use the same story progress for both. The two outer lines come from [the live Chronicle](../../../../lib/story/chronicleText.ts#L140-L144). The middle line is Noah’s proposal.

| When the player opens the Chronicle | Byline | Player’s title |
|---|---|---|
| Before Nokama’s introduction clears | Nobody asked you to write this down. | None |
| After her introduction clears, including after the request, until the second card is completed | You were going to write it down anyway. | None |
| After completing the second card, or if already appointed before rollout | Kept by the Chronicler. That's you now. | Chronicler |

**Current behavior.** [The arrival dialog](../../../../app/components/SceneQueue.tsx) uses [the title line](../../../../lib/story/chronicleText.ts#L155-L160) for both individual and group introductions. [The title check](../../../../lib/company/choices.ts#L92-L95) treats meeting Nokama as appointment for both [the Chronicle](../../../../app/chronicle/components/ChronicleClient.tsx) and [the player card](../../../../app/components/CharacterView.tsx). Separate those events. Remove the early announcement from both arrival paths, including the accessible description.

**EXTENSION · order and saves.** Use distinct keys in the existing story records for both entries. Extend the queue, Home cards and Chronicle to handle them. Clearing Nokama’s arrival, including a skipped or combined introduction, makes the request eligible. Acknowledge the second card to save the appointment and update both surfaces together. Never tie the title to an animation finishing. Resume an interrupted card without advancing past it. Preserve existing title holders at rollout. They can still receive both stories without a second appointment or a change of byline.

**Pacing.** One eligible card per pack close. For someone who no longer opens packs, a later Home visit can advance one eligible card. No real overnight wait, missed crossing, drawing input or requirement to read the Chronicle. Give an early Vahi its own moment without making the player wait for the ferry.

**A possible echo for later, still unwritten.** On the ferry the player can turn up whenever they like and draw what happens. By the Light, they should be willing to tell a friend in advance that they will be there. Home can then be the pleasure of having plans. Do not require the ferry itself, a favorite mask or a particular old page for the reveal.

### Keep during review

- **Keep** Nokama's wet wall, the gesture of making room and the later new line. Someone who records other people deserves the experience of being recorded. The pair can carry that thought without extra dialogue.
- **Keep** Onua's tunnel wide enough for two, the guard's shield in Hau 5 and Matatu's boat held from shore without taking credit. Each can reward the same idea independently, in any order.
- **Keep** Kaukau 3, Miru 5, Huna 6, Rau 8 and the pebble at Matatu 5 and 10. Let the island have stories of its own.
- **Continuity review later** · Mahiki 8 assumes a Toa's shape is too big. It can first appear after transformation. Consider a distinct late recollection or variant. Preserve the delight of keeping the disguise until supper. Review Akaku 5 and Rau 10 together so two name hints never become a running evasion. No wording changes proposed yet.

### Functionality and continuity decisions parked for later

- **EXTENSION** · Use separate story keys for memories. The current entry evaluator sees masks only. It would need to consider prior scene acknowledgments and order the new cards. Existing story rows can hold one-time keys. A replayable memory browser or a new player-authored journal would be a **NEW FEATURE**. Start with the ordinary Chronicle. The small cards and entries can be silent.
- **NEW FEATURE** · Discovering and wearing an actual Avohkii with persistent identity, art and title changes requires a grant path, a lasting transformed state and presentation beyond the current arrival renderer. Adding a second Mythic directly to the catalog would put it in random draws, including better gifts and Akaku previews, and change Vahi odds. Keep it out of that pool. Simpler **EXTENSION** for a prose test only — a one-time story scene and a Chronicle entry without a wearable item. It would not deliver the complete transformation. Reserve the existing equip click for a saved mask change. Decide any further reveal sound with the scene.
- **EXTENSION** · Leave legacy `light` hidden and retain Golden achievements separately. Record the actual reveal under a fresh key. Credit existing collections, keep powers and possessions, and stage catch-up without replaying earned introductions. If everything is earned already, allow the next story beat on an ordinary visit without requiring new milestones. A missed visit costs nothing. Never send a backlog of memories and the reveal together.
- Test a first-pack Vahi, an Akaku look that is swapped away, a late Vahi, Golden first, a skipped gathering with Nokama, a long break, a player who never changes masks, and a complete collection with nothing left to unlock. Ensure no goal, mask origin, screen reader announcement or old entry gives the reveal away.
- The original design's proposed extra-pack power and playable Golden powers are separate decisions. The collection text still refers to an unavailable friend bonus. Verify any retired quotations against the original work before reusing them.

### Canon and adaptation

The [BIONICLE Encyclopedia, Chronicler and Chronicler's Staff](https://files.maskofdestiny.com/story/books/guides/Bionicle%20Encyclopedia.pdf#page=17) associates the appointment with the six Turaga and the staff with Nokama. Making her the personal teacher is our emphasis. [Takanuva](https://files.maskofdestiny.com/story/books/guides/Bionicle%20Encyclopedia.pdf#page=104) supports the Avohkii transformation. [Time Trap](https://files.maskofdestiny.com/story/books/novels/adventures/10%20Time%20Trap.pdf#page=5) describes time manipulation. Recovering personal memories through Vahi is an original use in this game. The race and fishing plan are original scenes.

## Next session

Continue on `narrative/working-notes`. Review the proposed middle byline, ferry dialogue and exact appearance of the one-time effect. The permanent title beneath the saved entry is settled. Return to the mist transition, the six preview benefits and the wording of the six dashboard lessons before implementation. Keep the Kaukau investigation separate. Continue with the cast, individual masks, recurring relationships, memories, transformation, Home and the final continuity pass.
