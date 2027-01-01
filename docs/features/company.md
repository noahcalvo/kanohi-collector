# The company, equipping and powers

Up to sixteen characters each wear one mask: you, six Toa, six Turaga and three hidden companions. A mask gives half its power until its wearer trusts you fully. Everyone's powers add up, each to a limit.

## Code

- `lib/company/cast.ts`: who they are. `rules.ts`: who can wear what, and full power. `choices.ts`: what the page offers. `wear.ts`: changing one mask. `sets.ts` and `savedSets.ts`: saved sets of what everyone wears.
- `lib/buffs.ts`: adding powers up. `POWER_LIMITS` in `lib/constants.ts`. `lib/powers.ts`: the words of the powers sheet.
- `/api/company/[character]/wear`, `app/hooks/useWear.ts`.
- `app/components/`: `Company`, `CharacterView`, `WhoWearsIt`, `PowersSheet`, `CharacterHead`, `Head`, `FaceButton`.
- Saved sets: `/api/company/sets/[place]`, `app/hooks/useSavedSets.ts`, `SavedSets`.
- Motion: `app/lib/equipMotion.ts`, `app/lib/faceTap.ts`.
- Tests: `company`, `wear`, `choices`, `companyView`, `powers`, `equipMotion`, `faceTap`, `sets`, `savedSets`, `savedSetsView`, `packLoss`.

## Watch out

- Each color is its own mask. Two characters never wear the same mask in the same color.
- Only you can take a mask off, which puts your old one back on. Toa and Turaga always wear something.
- A change that lowers pack storage can cost stored packs, so the server answers 409 until the player confirms.
- `saveCompany` (`lib/company/saveCompany.ts`) is the only way to save a change of masks. It settles the timer, asks about lost packs, and saves everyone in an order that never has two of them in the same mask.
- The snap and its sound come only once the change is saved.
- Nobody who hasn't been met on screen is named or hinted at, companions above all.
- You are a Matoran, with a different head from the Toa and Turaga.

## Details

- [Equip](../spec.md#5-equip), [saved sets](../spec.md#saved-sets), [power by level and the limits](../spec.md#buff-scaling-by-level)
- Look: [motion](../UI.md#motion-and-interaction), [companions](../UI.md#companions), [shared components](../UI.md#shared-vocabulary)
- Why: [cast and favor](../superpowers/specs/2026-12-28-toa-turaga-chronicle-design.md#the-cast), [your powers](../superpowers/specs/2026-12-29-your-powers-design.md), [equipping](../superpowers/specs/2026-12-28-mask-art-and-reveal-design.md#part-3-equipping), [saved sets](../superpowers/specs/2026-12-31-saved-sets-design.md)
