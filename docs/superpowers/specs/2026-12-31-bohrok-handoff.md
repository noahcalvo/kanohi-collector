# The Bohrok · narrative and mechanics handoff

31 December 2026 · Kanohi Collector · based on `main` at `c933f0e`

**Start here.** Noah chose the Krana in the familiar pack as the way into the Bohrok story. This replaces the earlier ferry and stone eye proposal. The design conversation is complete for this pass. No game code, art, migration or simulation has been delivered. The next pass is about pacing and story approval.

## What the player experiences

The player has spent weeks looking at a wrapper with two faces. One day the outline on the Krana half lights up. That detail has been there since their first pack.

The Krana give someone with a nearly full Kanohi collection something new to chase. Every Krana worn makes every other one stronger. By doing the thing they enjoy most, collecting and equipping masks, the player gradually brings the entire company under the swarm's influence. Then each of the twelve original Kanohi matters again.

Keep the island a peaceful place to return to. Tell the invasion through missing pages of the Chronicler's own record and the voices of Toa and Turaga living through it. Inside those accounts the danger is present. Outside them, nobody gets worse while the player is away. Build anticipation through details the islanders notice, the sound of the swarm, and things the player recognizes. No countdown, combat loop, daily obligation or loss of progress.

## Copy to carry forward

Preserve the approved selections verbatim, including the capitalization and punctuation of the action. Keep the benefit plain. Leave the release condition a mystery until the twelfth wearer. The action is a statement.

### First equip

**The Krana**

> Unlike a Kanohi, a Krana cannot simply be taken off.
>
> Each Krana worn makes all the others stronger.
>
> When one takes hold, Kanohi of that hero's original color disappear from your collection. You will no longer find them in packs.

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

For the first simulation, require the Chronicler title, both earlier memories seen, and 54 distinct original-series Kanohi type and color combinations. Count each combination once. Exclude Vahi and hidden companion variants in the first model. Use the normal 20-hour memory rest and scene queue. The number 54 and the counting rule are starting assumptions. Measure how often players have already passed 54 by the time the shop appears. If necessary, test a few ordinary packs after the shop to give players time to use favorites.

**Draft opening**

> You've reached a curious place in your Chronicle.
>
> Between an account of the Great Kakama and a rather unflattering drawing of Matau, someone has torn out several pages.
>
> You can still make out the impression of a few words on the page beneath.
>
> *They've begun to wake.*

### 2 · The other half of the pack

Guarantee at least one Krana within the two slots of the next ordinary pack the player opens after the memory. Whenever a pack contains one, gently trace the Krana half of the existing pixel art as the pack opens. Let players discover the sign. Keep the outline visible with reduced motion and sound off. A soft hollow click is an option. A preview, swap, retry or interrupted reveal must never consume the guarantee twice or lose it.

**Draft first discovery**

> It looks a little like a Kanohi.
>
> It's considerably softer than you expected.
>
> Did it just move?

Every pack contains exactly two items total, including Krana; never add a third item. During invasion, each slot independently rolls for Krana, otherwise yielding a Kanohi subject to color restrictions and rarity protection. After the guaranteed introduction, the probability of Krana per slot is min(100%, 10% + 11.25 percentage points × number of equipped Krana). At 0 through 8 wearers this is 10%, 21.25%, 32.5%, 43.75%, 55%, 66.25%, 77.5%, 88.75%, 100%; it remains 100% at 9–12. At eight or more wearers, both slots yield Krana during invasion. Tunneling may increase the effective rate but never above 100%. The formula is a design target pending simulation. Start with eight shapes in six active swarm colors, 48 collectible combinations. No Krana levels in the first model. The full collection is an optional pursuit. Check lore, colors and powers before writing entries.

| Shape | Power | Gameplay idea to test |
| --- | --- | --- |
| Xa | Strategy | Redirect protodermis into a different mask |
| Za | Telepathy | X-ray preview showing color only, not mask type |
| Ca | Shielding | Increase pack stacking capacity |
| Vu | Flight | Faster pack generation |
| Su | Strength | More protodermis |
| Yo | Tunneling | Multiply Krana per-slot drop rates and Krana buff rates |
| Ja | Radar | Regular X-ray vision (full mask preview) |
| Bo | Night vision | Improved rarity odds |

These are ideas for game effects. Check interactions with Akaku previews, storage, rarity limits and Vahi before committing to a power list.

### 3 · Draw everyone into the swarm

Only the six Toa and six Turaga participate. The player and hidden companions stay outside the swarm. Allow either group to wear any Krana color. During the invasion, a committed Krana stays in place. Nobody can be freed before all twelve are wearing one at the same time.

On each binding, suppress the hero's original Kanohi color across all mask types: e.g. binding Gali removes blue from ordinary draws and temporarily hides all owned blue Kanohi. Preserve ownership, levels and progression in underlying data. Any equipment using that color must switch to an eligible owned gray equivalent if available, otherwise become unequipped. Apply this atomically with binding. Do not suppress Krana colors. Restore the color and hidden collection entries when its hero is freed. During rescue, qualifying original-mask draws explicitly bypass color suppression; ordinary draws remain restricted until the corresponding rescue. Test shared color IDs, gray fallback availability and protected rewards so no state can strand the player.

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

Show a cutscene of all twelve characters wearing Krana, then fade to black. The player appears in darkness. Use brief dialogue that conveys darkness and aloneness, followed by a short demonstration of how an original Kanohi frees its hero. Return to dashboard Home. Dialogue and demo staging require Noah's approval; the demo must not silently consume a real rescue or reward. Save the rescue phase permanently before the sequence so interruptions or the first rescue cannot lock the remaining eleven again. Rescue-phase slot odds override the invasion formula, including the 100% Krana guarantee, so original Kanohi can be drawn again. Exact rescue odds remain open for simulation. Rescue draws must be possible even if all ordinary colors are suppressed; explicitly test the transition and fallback draw pool.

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

Use the existing catalogue and character IDs. The stored spelling for Nokama's color is `perriwinkle`. Preserve it. Each rescue animation shows the Krana coming off and the hero equipping their original Kanohi. The rescue must leave that original mask equipped on the hero. Resolve any unique-equipment conflict explicitly without silently taking the player's mask; test how the newly awarded copy and existing equipment interact.

Give each rescue its own passage. Turaga speak about village life under threat. The Toa share what they witnessed beyond the Chronicler's sight. Let the player encounter the twelve in any order. Reserve revelations requiring a fixed sequence for the ending. Possible subjects include the voices Lewa heard, the nests Onua found, Gali's evacuation, Pohatu and the Matoran builders, Kopaka watching the formations, and Tahu's descent. Ten liberation passages still need approval.

**End of scope.** The arc concludes when all twelve heroes are freed. Toa Nuva, energized protodermis transformation, Nuva packs and any post-Bahrag Krana power reversal are deferred to a separate proposal. The completion scene and post-rescue equipment rules still need approval.

## Balance tests and open decisions

All numbers below are **unvalidated**. The invasion power curve, effective drop rates, caps and exact rescue safeguards require simulation. The proposed drop-rate formula and gameplay power directions above supersede the earlier ideas.

| Phase | Basis | Starting values in order of wearers |
| --- | --- | --- |
| Invasion | Percentage of each Krana's base effect, 1 through 12 | 100, 110, 125, 150, 175, 200, 225, 250, 275, 300, 350, 400% |

- **Access to all twelve.** Meeting every Toa does not guarantee every Turaga has arrived. Let collecting begin early. Test requiring all twelve arrivals before the first binding, with no advance spoilers. Compare that delay with guaranteeing access to missing wearers through normal draws. Make sure twelve usable Krana are attainable with bounded bad luck. Start by allowing separately owned duplicates to count.
- **Time under the swarm.** Test the specified escalating independent per-slot drop rate, with a possible guarantee after a run of misses and protection against a prolonged final rescue. Measure median and 90th-percentile packs and active days from shop to memory, first equip to twelfth, and twelfth to last rescue. Compare casual play, active play and old saves that already meet the gates. Include someone without favorites equipped. Nothing expires.
- **Favorites and caps.** Favorites currently depend on worn Kaukau or Ruru. Once all twelve are bound, the player's own mask may be the only source. Test preserving favorite lift during rescue. Compare actual marginal benefits at each count, including caps, pack storage and the loss of displaced Kanohi effects. Do not raise global caps without measuring the original game too.
- **Power during rescue.** Test how remaining Krana effects decline or persist as heroes are freed, and how restored Kanohi effects interact. Avoid double-counting and abrupt loss of progression. Post-rescue balance is open; do not implement Nuva or energized protodermis in this scope.
- **Which draws count.** Start with ordinary opened packs. Decide Vahi, gifts, previews, companion colors explicitly. A protected reward must survive. Process slots in order, allowing two different rescues in one pack and one rescue for two identical draws. Queue both scenes if necessary. Keep freed characters clear of another binding until the finale. Confirm how previous loadouts return, color suppression is lifted, and original masks are equipped during rescue.
- **Narrative review.** Confirm the remaining ten rescues, the opening, reveal, first discovery, twelfth wearer, explanation of the cure, finale and interface text with Noah. Keep the protagonist's record distinct from witnesses' experiences. Possession of all twelve, rescue by drawing their masks, and color suppression are game inventions. Keep those separate from historical lore.

## Where to resume

Read `AGENTS.md` and only the relevant sections of `docs/IDENTITY.md` and `docs/features/`. Useful code at the reviewed commit.

- `lib/story/memories.ts`, `memoryTurns.ts`, `entries.ts` and `lib/constants.ts` for story order, arrivals, the shop exception and memory rest.
- `lib/company/cast.ts`, `rules.ts`, `lib/staticData.ts` and `lib/favorites.ts` for original colors, unique worn combinations and favorite lift.
- `lib/draw.ts`, `lib/buffs.ts`, `lib/packs/` and `app/lib/packReveal.ts` for caps, protected rewards, reservations, replay and wrapper timing.

**Next session** · First simulate pacing and power offline. Then show Noah the tradeoffs and review the remaining prose in small batches. Record decisions here before implementation. Work without subagents. Stop before live data, schema, application changes or replacement art. For any future implementation, read `docs/features/player-data.md` first. Preview and production share a database.

**Acceptance checks for the design pass** · Reproducible seeds and stated assumptions. Separate shop and memory moments. Exactly two items per pack; independent invasion slot rolls; two Krana guaranteed at eight or more wearers during invasion; Kanohi draws possible immediately upon rescue-phase entry. No impossible twelfth equip, including old saves. A bound on unlucky rescue waits. Every original color guaranteed once per rescue. No duplicate rescues on retries. No loss of earned items or stored packs. A visible reason to add each Krana before the finale; all twelve heroes freed and original masks equipped, with all suppressed collection entries restored. Report gaps honestly and leave the next prompt per `docs/HANDOFF.md`.
