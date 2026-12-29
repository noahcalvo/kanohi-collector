# Kanohi Collector · Narrative notebook

**29 December 2026 · Spoilers for the creative team.** Phase 1 mapped against `origin/main` at `273a97e`, including PR #18. Phase 2 is open. Noah directs and approves the writing. This is a working document only. No authorization to change the game.

## Approved direction from Noah

Read [Identity](../../../IDENTITY.md) first. The decisions below supersede the first-gold transformation in the [Chronicle design](../2026-12-28-toa-turaga-chronicle-design.md). The [six stages](../2026-12-29-emotional-journey-proposal.md) guide the writing. Their triggers are still open. No visible chapters, login requirements, deadlines or penalties for being away.

- The unnamed Matoran is Takua. Never print that name in player-facing material, even after the reveal. Fans should be able to work it out. Let recollections be whole experiences with people, places and feelings. No interrupted introductions to hide a name.
- The faded blue Pakari is who you were. You wake alone. The island gradually shows that it remembers you.
- Nokama recognizes curiosity and teaches you to be the Chronicler. Before the Vahi, you record the present. The Vahi helps you recover your past. The Avohkii transforms you into Takanuva and you begin writing the future.
- Transformation is the climax. Belonging is the resolution. The island goes on. Aim for two to three months as a Matoran with roughly ten enjoyable minutes available a day. A short visit is complete in itself.

### Approved player-facing prose · awaiting implementation

**Polish · first tutorial slide.** Preserve the physical comedy of the slipping mask, the doubt about owning it and the mist. The voice calling out implies someone is looking for you too soon. The fishing boat lets the island go about its business. [Original and approval record](story.md#tutorial).

**Live**

> Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.
>
> Mist hides the rest of the island. Somewhere inside it, someone is calling.

**Approved**

> Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.
>
> Mist hides the rest of the island. Beyond the reef, a small fishing boat drifts in and out of view.

No other new lines approved this session. [Arrivals and trust](story.md) and [mask entries and crab](story-chronicle.md) remain intact.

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

**What if the Chronicler is very good at noticing what everyone else did, and has to learn to give himself a little credit?** The player already records personal experiences, including mistakes and jokes. The blind spot is narrower. When a friend needed help, the Chronicler remembers the friend's part best. Other people can supply the missing detail. This is a habit in a few stories, never a rule for every entry or a device for hiding a name.

**EXISTING** means the same event can carry the beat with content alone. **EXTENSION** changes triggers, presentation or conditional prose in an existing system. **NEW FEATURE** adds a mechanic, distinct interaction or new persistent state. No part of this proposal is approved for implementation.

| Stage and support | Trigger and place | What the player encounters | What must already be known |
|---|---|---|---|
| I · Awakening · EXISTING | Start tutorial, first slide | Approved fishing boat opening above. Claiming a Great Mask brings another stranger to share the island with. | Nothing. Each possible first Toa has to work alone. |
| II · Familiar faces · EXISTING | Vakama or Whenua arrives in mist, or the first gift waits on Home | The guard greets you like an old friend, Whenua studies your mask, the delighted crab drops a pack on your foot. Keep the live passages. | No assumed order. A person or a crab may recognize you well after Nokama arrives. |
| III · The Chronicler · EXISTING | Nokama arrives, then later reaches full power. Arrival, byline, Home card and Chronicle | Keep her invitation and the immediate title for this version. The work gives the title meaning. When she reads the wall, someone else has taken the trouble to record you. | Arrival needs no earlier meeting. Her wall line needs her invitation. Do not require this second encounter before Vahi can work. |
| IV · Remembering · EXTENSION | Once Vahi is owned and Nokama's scene has cleared, offer a first memory through a Home card and save it in the Chronicle. For the race below, also require Vakama's arrival and a first crab gift opened. | The guard remembers a detail you skipped. Sample below. Other fragments can follow existing discoveries and friendships, each about a person already introduced. | Establish the guard and crab in the memory itself too. If either is missing, use a different eligible memory first. A lucky early Vahi needs an immediate sign of recognition even if the fuller recollection waits. |
| V · The Light · NEW FEATURE | After a small sequence of memories and enough friendship moments, test the third distinct Toa full-power card as a pacing reference. Once the preceding cards have cleared, use a separate Home scene. | The Chronicler tries to work out whose mask this is, as the player has done for other masks. This time it fits them. The Avohkii transforms them. The name Takanuva comes after the change. | The player knows the job, has remembered their own part in a friend's story and has seen a mask bring someone to them. No specific Toa, late mastery entry, Golden Mask or past equip action required. |
| VI · Home · EXTENSION | First subsequent ordinary pack closed after the reveal and the guard's introduction, or the next such pack if the two come in reverse order. Quiet Chronicle entry. | The first dated plan with a friend, below. The collecting loop, visits and friendships continue. | The change has happened. The guard is familiar. The line works even if the player never saw the boat. No real appointment or time limit. |

**Why the change might matter.** The game has spent months asking who should wear each mask. In the Light scene, let the Chronicler go down the familiar list of friends before realizing they belong on it. The interface already asks “Who wears it?” when equipping. Using that phrase in the scene costs less than building a special choice screen. Nobody should have to guess the right answer or actually have opened the equip menu.

**Order exceptions · EXTENSION.** If Vahi arrives before Nokama, its first Home card can give a small recollection of the old mask slipping even when it was new. It needs only the old mask, which the player already wears by default. After Nokama, if neither guard nor crab is available, recall the feel of the wet wall beneath your fingers from an earlier visit. Use the same card and Chronicle format. A player with an old save and no remaining unlocks can receive the race at Home once its conditions are met, then further memories on later visits. After the reveal, if even opening another pack is unnecessary, let the first return Home with the guard known carry the fishing entry instead. Keep the new entries readable even after a skip.

### New writing for discussion only

**A Vahi recollection · the race**

> You remember telling the guard how the crab won her first race. He listened all the way through.
>
> "You left out the part where you got off and pushed."

**Home · a first line about tomorrow**

> Tomorrow the guard and I are going fishing.

The switch to first person would be a deliberate exception for a line visibly written by the player. Keep second person around it. No player text input. No real-world day check. Neither draft is a quotation from another work.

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
- The original design's proposed extra-pack power and playable Golden powers are separate decisions. The collection text still refers to an unavailable friend bonus. For the tutorial pass, review the history interruption, unnamed bearers, the gray-mask explanation and verify each attributed quotation at its source.

### Canon and adaptation

The [BIONICLE Encyclopedia, Chronicler and Chronicler's Staff](https://files.maskofdestiny.com/story/books/guides/Bionicle%20Encyclopedia.pdf#page=17) associates the appointment with the six Turaga and the staff with Nokama. Making her the personal teacher is our emphasis. [Takanuva](https://files.maskofdestiny.com/story/books/guides/Bionicle%20Encyclopedia.pdf#page=104) supports the Avohkii transformation. [Time Trap](https://files.maskofdestiny.com/story/books/novels/adventures/10%20Time%20Trap.pdf#page=5) describes time manipulation. Recovering personal memories through Vahi is an original use in this game. The race and fishing plan are original scenes.

## Next session

Start with the single question at the top of Phase 2. If approved, map one remembered act of friendship to the decision to wear the Avohkii. Then settle the timing of Nokama's teaching before drafting the tutorial. Continue with the cast, individual masks, recurring relationships, memories, transformation, Home and the final continuity pass. Move only Noah's confirmed decisions and verbatim lines into the approved section.
