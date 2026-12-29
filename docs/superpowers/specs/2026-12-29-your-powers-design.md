# Your powers: design

**Status:** approved by Noah on 2026-12-29. Noah chose the sheet from Home on 2026-12-29, from [three working mockups](2026-12-29-your-powers/mockups.html) with a made-up player.

## Why

Noah wants to see, in one place, everything the worn masks give. Today each character shows only their own mask's power. The server adds them all up, and no page shows the result.

It serves **Belonging** (you see who is helping you, and with what). It must stay a calm list and not turn Home into a game HUD, which would work against **Tranquility**.

## What it is

A quiet button on Home, **Your powers**, under **Change mask**. It opens a sheet like your own: at the bottom of a phone's screen, centered on a wide one.

The sheet has a row for each power someone gives, always in this order:

| Power | Total, for example | When opened, it explains |
|---|---|---|
| Pack storage | +3 packs | You can store 6 packs. |
| Pack timer | 1h sooner | How much earlier each pack is ready. |
| Rarity odds | +20% | Rares and Mythics turn up more often. |
| Discovery | +5% | How often a mask you have gets another chance to be a new one. |
| Color variants | +2.5% | New colors turn up more often. |
| Protodermis | +8% | More from every mask you find again. |
| X-ray | Sees into 10% of packs | Shows the masks before you open the pack. |

- **A row** has the power's name, its total, the heads of whoever gives it, and a bar that shows how close it is to its limit. A full bar says "At its limit".
- **Tapping a row** opens it, one at a time: the explanation, then each person with their mask, its level, full or half power, and their part, such as "Tahu, Hau level 2 · Full power, +2 packs".
- **Powers nobody gives** share one line at the bottom: "Nobody gives these yet: Discovery".

## Exact cases

- Totals and parts come from the game's own rules (`companyPowers`, `powerShare`, `POWER_LIMITS`), so they include half power and limits. The words for them are new, as the current ones say "cooldown".
- Parts are shown before the limit. They can add up to more than the total, and "At its limit" is why.
- Pack storage counts whole packs. Half a pack alone reads "Not a whole pack yet", and that person's part reads "+½ pack". A mask can also give a quarter, such as "+¼ pack".
- A pack timer part reads "+20% speed". Hours don't add up from person to person, and speed does.
- Someone whose arrival hasn't been shown yet still counts, as "Someone", with the shape in the mist and without their mask's name. They come last, as their place in the order would say who it is.
- Your old mask and Vahi give nothing yet, so they have no row.
- While nobody you've met gives any power, the button isn't there. Otherwise it would give away that someone has joined before their arrival is shown.

## Approaches

| Place | Trade-off |
|---|---|
| **A sheet from Home** (chosen by Noah) | One tap from where masks are changed, and Home stays calm. You have to open it. |
| Always on Home | Nothing to open, but it pushes the villages down by most of a phone screen |
| In the Collection | Next to the masks, but nobody is equipped there, and its numbers are at full power |

## Claude's calls, for Noah to change

- All new words: the button, the totals, the explanations and "At its limit".
- The sheet is only for reading. To change a mask you close it and tap the person.
- **Sound:** silent, as opening and reading always are.
- **Motion:** the bars fill once as the sheet fades in, nothing else. With reduced motion the bars don't move.
- No lesson points to it.

## Not included

- Any change to the rules, the limits, the database or the API.
- Advice on who should wear what.
- New words for powers elsewhere in the game.

## Building it

- `lib/powers.ts`: a pure function from the company, the masks and who is unmet to the rows, and the words for them. Tested, including limits, half packs, an unmet friend, and that the totals match `companyPowers`.
- `<PowersSheet>` in `app/components/`, on the shared `<Sheet>`, `<Button>` and `<CharacterHead>`. `Company` gets the button and opens it.
- The shape in the mist moves out of `Company` so that both can use it.
- Each row is a button that says whether it's open. Escape closes the sheet, and focus goes back to the button.
- `docs/spec.md` (main screen) and `docs/UI.md` (shared vocabulary) change with it.
- Checked in a browser at phone and desktop size, by keyboard, and with reduced motion.
