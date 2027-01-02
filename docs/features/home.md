# Home

The pack is the biggest thing on the page. Around it: the timer, the crab when it has a gift, you above still water, and a row of heads for each region. Scenes and lessons play over it, one at a time.

## Code

- `app/(home)/page.tsx` loads the data. `app/components/HomeClient.tsx` puts the page together.
- Pack: `PackArea`, `PackStack`, `TimeCall`, `TimeToReadyCountdown`. Crab: `CrabCard`, `CrabArrives`, `FriendPackCard`, `Crab`. A friend's link: `AddFriend`.
- You: `PlayerCard` and your own sheet, `Reflection`, `app/lib/reflection.ts`. Your eye color comes from `PlayerEyes` and is chosen in `app/settings/EyeColorPicker.tsx`.
- Regions: `Company`, `VillageRow`, `RegionSign`, `app/lib/sideScroll.ts`.
- Saved sets: `SavedSets` and `useSavedSets`, under the villages once the shrine is found. See [company](company.md).
- The map of the island: `Destination` by your reflection, `IslandButton` under the villages, `IslandMap`, `RegionCard`, `useExploring`, `app/lib/islandLayout.ts`, `lib/exploration/view.ts`, and its words in `lib/exploration/words.ts`. Which packs it changes: [packs](packs.md).
- What plays first: `app/lib/sceneOrder.ts`, `app/components/SceneQueue.tsx`.
- Tests: `packArea`, `companyView`, `sceneOrder`, `sideScroll`, `lessonPlaces`, `crab`, `islandMap`.

## Watch out

- On your sheet, picked and worn are different. Trying on is silent and never sent. Only **Wear mask** or **Put your old mask back on** saves.
- The loading placeholder has the same sizes as the page (`YOU_HEAD`), and gives away nobody.
- A companion who hasn't been met leaves no gap, arrow or shape.
- Both map buttons wait for the last alliance scene (`showsIsland`). Once the map is available, `Destination` stays by your reflection even when the region is null (the whole island). An open map counts as covering the page, so no scene plays over it.
- The arrow by a row blinks three times and then holds still for good.
- Home lives in `app/(home)/` so its `loading.tsx` covers only Home. See [player data](player-data.md).

## Details

- [Main screen](../spec.md#2-main-screen), [your reflection](../UI.md#your-reflection), [companions](../UI.md#companions), [the map](../UI.md#shared-vocabulary)
- What everyone wears and gives: [company](company.md). What plays over Home: [story](story.md).
