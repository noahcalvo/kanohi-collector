# The Bohrok · narrative and mechanics handoff

31 December 2026 · Kanohi Collector · based on `main` at `c933f0e`

**Start here.** Noah chose the Krana in the familiar pack as the way into the Bohrok story. This replaces the earlier ferry and stone eye proposal. The design conversation is complete for this pass. No game code, art, migration or simulation has been delivered. The next pass is about pacing and story approval.

## What the player experiences

The player has spent weeks looking at a wrapper with two faces. One day the outline on the Krana half lights up. That detail has been there since their first pack.

The Krana give someone with a nearly full Kanohi collection something new to chase. Every Krana worn makes every other one stronger. By doing the thing they enjoy most, collecting and equipping masks, the player gradually brings the entire company under the swarm's influence. Then each of the twelve original Kanohi matters again.

Keep the island a peaceful place to return to. Tell the invasion through missing pages of the Chronicler's own record and the voices of Toa and Turaga living through it. Inside those accounts the danger is present. Outside them, nobody gets worse while the player is away. Build anticipation through details the islanders notice, the sound of the swarm, and things the player recognizes. No countdown, combat loop, daily obligation or loss of progress.

## Copy to carry forward

Preserve these selections verbatim, including the capitalization and punctuation of the action. Keep the benefit plain. Leave the release condition a mystery until the twelfth wearer. The action is a statement.

### First equip

**The Krana**

> Unlike a Kanohi, a Krana cannot simply be taken off.
>
> Each Krana worn makes all the others stronger.

**Button** · `It takes hold`

### Lewa, on finding the green Miru

> "How long was I gone?"
>
> You tell him.
>
> "I thought I'd never wind-fly again."
>
> He sits beside you for a little while.

Noah chose this first revision. Keep the solemn Treespeak and the quiet company at the end.

### Whenua, on finding the dark gray Ruru

> "There are tunnels beneath Onu-Koro that even I didn't know about."
>
> His eyes glow with reverence.

Noah wanted sincere wonder here. Watch for repeated narrator asides that hedge a character's feelings or turn the last line into a wry joke. Let the feeling stand.

Everything else quoted below is a draft. Noah approves every line before it ships. Keep the player unnamed and protect the later identity reveal in all player-facing surfaces.

## The arc

### 1 · Give favorites their own moment

Keep **The little shop** and favorites where they are. They follow discovery of all twelve ordinary Kanohi types. **Seven sets of footprints** belongs to meeting all six Toa. Let each scene land before **The Chronicler's Missing Pages**.

For the first simulation, require the Chronicler title, both earlier memories seen, and 36 distinct original-series Kanohi type and color combinations. Count each combination once. Exclude Vahi and hidden companion variants in the first model. Use the normal 20-hour memory rest and scene queue. The number 36 and the counting rule are starting assumptions. Measure how often players have already passed 36 by the time the shop appears. If necessary, test a few ordinary packs after the shop to give players time to use favorites.

**Draft opening**

> You've reached a curious place in your Chronicle.
>
> Between an account of the Great Kakama and a rather unflattering drawing of Matau, someone has torn out several pages.
>
> You can still make out the impression of a few words on the page beneath.
>
> *They've begun to wake.*

### 2 · The other half of the pack

Guarantee a Krana in the next ordinary pack the player opens after the memory. Whenever a pack contains one, gently trace the Krana half of the existing pixel art as the pack opens. Let players discover the sign. Keep the outline visible with reduced motion and sound off. A soft hollow click is an option. A preview, swap, retry or interrupted reveal must never consume the guarantee twice or lose it.

**Draft first discovery**

> It looks a little like a Kanohi.
>
> It's considerably softer than you expected.
>
> And you're fairly certain it just moved.

Model a bonus third item alongside the usual two Kanohi. Preserve the original two draws, rarity protection and pack cadence. Start with eight shapes in six active swarm colors, 48 collectible combinations. No Krana levels in the first model. The full collection is an optional pursuit. Check lore, colors and powers before writing entries.

| Shape | Power | Gameplay idea to test |
| --- | --- | --- |
| Xa | Strategy | Choice between two pack offerings |
| Za | Telepathy | Improved favorite odds |
| Ca | Shielding | Avoid gray draws |
| Vu | Flight | Faster pack generation |
| Su | Strength | More protodermis |
| Yo | Tunneling | Better odds of an undiscovered color |
| Ja | Radar | See inside a pack |
| Bo | Night vision | Improved rarity odds |

These are ideas for game effects. Check interactions with Akaku previews, storage, rarity limits and Vahi before committing to a power list.

### 3 · Draw everyone into the swarm

Only the six Toa and six Turaga participate. The player and hidden companions stay outside the swarm. Allow either group to wear any Krana color. During the invasion, a committed Krana stays in place. Nobody can be freed before all twelve are wearing one at the same time.

**Make the power obvious on every equip.** Show twelve positions in Company. In the Krana detail, show how many are worn, current strength and the actual change the next equip will produce. Every worn Krana lights up together and its displayed power changes as the new one takes hold. Show the increase in text too. Never promise a boost that a cap silently cancels. Do not put the cure condition in the confirmation, hints, collection labels or accessible descriptions before the reveal.

**Draft example at four wearers** · 4 of 12 worn · 150% power · Equip another to increase all Krana to 175% power.

**Draft twelfth-wearer scene · One Voice**

> You've grown accustomed to the sound.
>
> A low, almost pleasant humming, somewhere beneath the island.
>
> Today, for the first time, you understand what it's saying.
>
> *You are all that remains.*

All twelve faces light together. The player is the last of this group wearing a Kanohi. Reveal how the original masks can now bring people back. Save this change of phase permanently so the first rescue cannot accidentally lock the remaining eleven again.

### 4 · Bring them home

Only draws after the twelfth equip count. On the first qualifying draw of each type, guarantee its original color and free its wearer once. A Hau becomes red even if the player already owns a red Hau. Later Hau draws use ordinary color rules, even while others remain captive. Keep the draw, normal duplicate and protodermis credit, and the recovered Krana. Let favorites help the player choose whom to pursue.

| Great Kanohi | Toa | Noble Kanohi | Turaga |
| --- | --- | --- | --- |
| Red Hau | Tahu | Orange Huna | Vakama |
| Blue Kaukau | Gali | Periwinkle Rau | Nokama |
| Green Miru | Lewa | Lime Mahiki | Matau |
| Brown Kakama | Pohatu | Tan Komau | Onewa |
| White Akaku | Kopaka | Light gray Matatu | Nuju |
| Black Pakari | Onua | Dark gray Ruru | Whenua |

Use the existing catalogue and character IDs. The stored spelling for Nokama's color is `perriwinkle`. Preserve it. If the player already wears the exact mask and color, preserve their equipment and resolve the conflict before auto-equipping a rescued character. Never take a mask from the player silently.

Give each rescue its own passage. Turaga speak about village life under threat. The Toa share what they witnessed beyond the Chronicler's sight. Let the player encounter the twelve in any order. Reserve revelations requiring a fixed sequence for the ending. Possible subjects include the voices Lewa heard, the nests Onua found, Gali's evacuation, Pohatu and the Matoran builders, Kopaka watching the formations, and Tahu's descent. Ten liberation passages still need approval.

### 5 · The descent and the first Nuva pack

After all twelve return, the Chronicle follows the Toa into the nests, through the Exo-Toa encounter and the imprisonment of the Bahrag. Energized protodermis transforms all six Toa together. Give the moment the same quiet space as becoming the Chronicler. A Kanohi Nuva pack becomes available alongside the original pack. Keep existing masks, colors, levels, stored packs and gifts. No extra max-level requirement in this design.

**Draft transformation**

> You've spent a great deal of time drawing these six faces.
>
> You could draw any one of them with your eyes closed.
>
> You'll have to learn them all over again.
>
> *The Toa Nuva.*

Krana remain equippable and freely removable. Reverse the incentive after the Bahrag fall. A lone Krana is powerful. Each additional one weakens all the others, leaving room for the Kanohi the player spent weeks leveling. The possession warning and lock retire permanently.

**Draft Vakama passage**

> "They're quiet now."
>
> He turns the little Krana over in his hands.
>
> "I wonder what they'll do with the silence."

## Balance tests and open decisions

All numbers below are **unvalidated**. Noah likes the reversal. The curves, drop rates, caps and exact rescue safeguards still need a decision.

| Phase | Basis | Starting values in order of wearers |
| --- | --- | --- |
| Invasion | Percentage of each Krana's base effect, 1 through 12 | 100, 110, 125, 150, 175, 200, 225, 250, 275, 300, 350, 400% |
| After Nuva | Percentage of a comparable max-level Kanohi, 1 through 6+ | 150, 125, 100, 90, 80, 70% |

- **Access to all twelve.** Meeting every Toa does not guarantee every Turaga has arrived. Let collecting begin early. Test requiring all twelve arrivals before the first binding, with no advance spoilers. Compare that delay with guaranteeing access to missing wearers through normal draws. Make sure twelve usable Krana are attainable with bounded bad luck. Start by allowing separately owned duplicates to count.
- **Time under the swarm.** Test a bonus drop guarantee after a run of misses and protection against a prolonged final rescue. Measure median and 90th-percentile packs and active days from shop to memory, first equip to twelfth, and twelfth to last rescue. Compare casual play, active play and old saves that already meet the gates. Include someone without favorites equipped. Nothing expires.
- **Favorites and caps.** Favorites currently depend on worn Kaukau or Ruru. Once all twelve are bound, the player's own mask may be the only source. Test Za or preserving favorite lift during rescue. Compare actual marginal benefits at each count, including caps, pack storage and the loss of displaced Kanohi effects. Do not raise global caps without measuring the original game too.
- **Power during rescue.** Try retaining the earned peak effects as the swarm recedes, with silver energized protodermis taking their place in the story. At 0, 3, 6, 9 and 12 rescues the proposed share transferred is 0, 25, 50, 75 and 100%. Avoid double-counting restored Kanohi. Compare the last rescue to the first Nuva pack for a sudden drop. This is an open game interpretation, with no additional spendable currency.
- **Which draws count.** Start with ordinary opened packs. Decide Vahi, gifts, previews, companion colors and any future Nuva draws explicitly. A protected reward must survive. Process slots in order, allowing two different rescues in one pack and one rescue for two identical draws. Queue both scenes if necessary. Keep freed characters clear of another binding until the finale. Confirm how the previous loadout returns and how the first Nuva pack works.
- **Narrative review.** Confirm the remaining ten rescues, the opening, reveal, first discovery, twelfth wearer, explanation of the cure, finale, Vakama and interface text with Noah. Keep the protagonist's record distinct from witnesses' experiences. Possession of all twelve, rescue by drawing their masks, and the transfer of power are game inventions. Keep those separate from historical lore.

## Where to resume

Read `AGENTS.md` and only the relevant sections of `docs/IDENTITY.md` and `docs/features/`. Useful code at the reviewed commit.

- `lib/story/memories.ts`, `memoryTurns.ts`, `entries.ts` and `lib/constants.ts` for story order, arrivals, the shop exception and memory rest.
- `lib/company/cast.ts`, `rules.ts`, `lib/staticData.ts` and `lib/favorites.ts` for original colors, unique worn combinations and favorite lift.
- `lib/draw.ts`, `lib/buffs.ts`, `lib/packs/` and `app/lib/packReveal.ts` for caps, protected rewards, reservations, replay and wrapper timing.

**Next session** · First simulate pacing and power offline. Then show Noah the tradeoffs and review the remaining prose in small batches. Record decisions here before implementation. Work without subagents. Stop before live data, schema, application changes or replacement art. For any future implementation, read `docs/features/player-data.md` first. Preview and production share a database.

**Acceptance checks for the design pass** · Reproducible seeds and stated assumptions. Separate shop and memory moments. No impossible twelfth equip, including old saves. A bound on unlucky rescue waits. Every original color guaranteed once per rescue. No duplicate rescues on retries. No loss of earned items or stored packs. A visible reason to add each Krana before the finale and a reason to mix equipment afterward. Report gaps honestly and leave the next prompt per `docs/HANDOFF.md`.
