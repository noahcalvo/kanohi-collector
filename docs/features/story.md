# Story

The Chronicle writes the player's story down as they go. Each moment is saved the first time it's reached, may play a scene once, and may bring a gift pack.

| Part | Rules | Words |
|---|---|---|
| Arrivals, full power | `lib/story/entries.ts` | `lib/story/text.ts` |
| Allies, first level, account, first friend | `lib/story/milestones.ts` | `lib/story/chronicleText.ts` |
| Sounds of Mata Nui | [Sound](sound.md) | `app/components/SoundScene.tsx` |
| The ferry | `lib/story/ferry.ts` | `lib/story/chronicleText.ts` |
| Memories, Naming day, The little shop | `lib/story/memories.ts`, `memoryTurns.ts` | `memories.ts`, `naming.ts`, `littleShop.ts` |
| Finding the shrine, which isn't in the Chronicle | `lib/story/shrine.ts` | The same file |
| Lessons | `lib/story/lessons.ts` | The same file |
| A story for each mask | `lib/story/maskStories.ts` | The same file |

## Code

- `lib/story/sync.ts` brings a player up to date. `scenes.ts` lists scenes still to show. `seen.ts` marks them. `chronicle.ts` decides what the page may show.
- Scenes: `app/components/SceneQueue.tsx`, and `<ScenePage>` for a new one. Page: `app/chronicle/`.
- Tests: `story`, `storyText`, `chronicle`, `ferry`, `memories`, `memoryTurns`, `memoryWords`, `naming`, `littleShop`, `lessons`, `milestones`, `maskStories`, `shrine`.

## Watch out

- **Every line needs Noah's approval, and the code matches the approved text word for word.** The text is in [this folder](../superpowers/specs/2026-12-28-toa-turaga-chronicle/): `story.md` (arrivals, tutorial, lessons), `story-chronicle.md`, `story-memories.md`. Mask stories are in [their design](../superpowers/specs/2026-12-29-mask-stories-design.md).
- A revision marked "for a later release" there is approved but not built. Leave the game's words alone until Noah asks for it.
- The Chronicle never shows a moment before its scene, or names anyone the player hasn't met.
- A memory is never announced beforehand, brings no gift, and rests 20 hours before the next. The little shop alone doesn't wait for that rest: it comes straight after the pack that completes the twelve.
- The name typed on Naming day never leaves the page.
- Naming day also unlocks sending packs to [friends](friends.md). Their packs don't count toward it, and neither does the one for a first friend.
- A new kind of scene also needs a place in `sceneOrder`, `knownMe` and `tutorialStory`.
- Saved keys this version doesn't know are ignored, never deleted.

## Details

- Rules: [the Chronicle and the crab's packs](../spec.md#6-the-chronicle-and-the-crabs-packs)
- How to write: [the voice](../IDENTITY.md#the-voice), [before changing existing words](../IDENTITY.md#before-changing-existing-words)
- Why: [Chronicle design](../superpowers/specs/2026-12-28-toa-turaga-chronicle-design.md), [milestones](../superpowers/specs/2026-12-29-milestones-design.md)
- Why, and the words of its scene: [the little shop](../superpowers/specs/2026-12-30-favorite-mask-design.md)
- Not approved, don't build from these: [emotional journey](../superpowers/specs/2026-12-29-emotional-journey-proposal.md), [memories and companions](../superpowers/specs/2026-12-29-memories-proposal.md)
