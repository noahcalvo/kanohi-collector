# Kanohi Collector

A calm web game about collecting the masks of BIONICLE's first island. This file is the map. Everything else is one link away: open what your task needs, and no more.

## Always

- **Nothing hurries the player.** Nothing expires, nags, or punishes being away. No streaks, no limited-time events, no visible currency.
- **The player is Takua, and the game never says that name.** They are "you". Becoming Takanuva is an intentional reveal, still to be built. Until then nothing a player can read gives it away, the README included.
- **Noah approves every line of story before it ships.** The code copies approved text word for word. See [story](docs/features/story.md).
- **Before revising existing prose, identify what makes the original valuable and what must survive.** Never rewrite a passage simply because it could be written differently.
- **New art is added, never swapped in.** Don't overwrite a drawing unless Noah says to replace it.
- **Players never lose anything they have:** masks, colors, levels, stored packs or gifts. If a change could cost them something, stop and ask Noah.
- **Lore is welcome, and it's checked, not remembered.** Quotes name their book or film. What a mask does in the game, its lore, and its history as a LEGO toy are always told apart.
- **The live database is shared with previews.** Read [player data](docs/features/player-data.md) before changing draws, saving, accounts or the schema.

## Start here

Read the one summary for your task. It names the code, the rules that catch people out, and the exact sections with the details.

| Working on | Read |
|---|---|
| Opening packs, odds, timer, gifts, X-ray, Vahi | [packs](docs/features/packs.md) |
| The pack opening animation | [pack reveal](docs/features/pack-reveal.md) |
| Mask catalogue, art, colors, levels, the Collection | [masks](docs/features/masks.md) |
| The sixteen characters, equipping, powers | [company](docs/features/company.md) |
| Home, your reflection, your sheet, the village rows | [home](docs/features/home.md) |
| Chronicle, scenes, the crab, ferry, memories, lessons | [story](docs/features/story.md) |
| First run, prologue, typed words | [tutorial](docs/features/tutorial.md) |
| Sound effects and music | [sound](docs/features/sound.md) |
| Friends, their codes and links, packs between friends | [friends](docs/features/friends.md) |
| Accounts, saving, database, API, stale pages | [player data](docs/features/player-data.md) |

Also, only when it applies:

- **Changing what a player sees, hears or reads:** the soul, pillars and voice in [docs/IDENTITY.md](docs/IDENTITY.md), and the look and motion in [docs/UI.md](docs/UI.md). Use its [shared components](docs/UI.md#shared-vocabulary) before writing new ones. Know which pillar your change serves. If it works against another one, tell Noah before you build it.
- **Changing a rule:** its section of [docs/spec.md](docs/spec.md). The admin routes and a 3D viewer are plans, not built.
- **Opening a pull request that adds or changes an animation:** include a GIF of it, as [docs/PULL_REQUESTS.md](docs/PULL_REQUESTS.md) describes.
- **Setup and changing the database:** [README.md](README.md).

## Reading without waste

Everything you print stays in context and is sent again with every later step.

- In the long documents (`spec.md`, `UI.md`, `IDENTITY.md`, designs), list the headings with `grep -n '^#' <file>` and read only the section you need. Never `cat docs/*`, or several whole files at once.
- Search first, then read the lines around the match. Don't read a file again that you've already seen.
- `docs/superpowers/specs/` says why a feature is the way it is. Open one design, when the summary doesn't answer you. A file named `-proposal` isn't approved, so don't build from it.
- These are history or huge, so leave them out of searches (`.ignore` does it for a plain `rg`, but not in Claude Code): `docs/superpowers/plans/` (finished work), the `.html` mockups (up to 400 KB each) and `docs/design.md` (January 2026, mostly never built). Don't open them unless Noah asks.
- Keep test output short: run the one test file while you work, and the whole suite once at the end.

## Handing over to a new session

**When you've finished a plan, or built the tasks you were given and the plan has more, stop.** Don't build it or offer to go on with the next task. Read [docs/HANDOFF.md](docs/HANDOFF.md) and end with a prompt for a new session, as it describes. This goes before any skill that offers to start or carry on. Only skip it if Noah asks, or if what's left is only a task or two and you've done little else.

## The code

Next.js 14 (App Router), TypeScript, Tailwind, Clerk, Prisma with Postgres, Vitest. Deploys on Vercel.

```bash
yarn dev
yarn test tests/<name>.test.ts
yarn test
yarn lint
npx tsc --noEmit
```

- Keep rules in small pure functions in `lib/`, apart from anything that reads or saves, and test them there. `app/api/` stays thin. Numbers are in `lib/constants.ts`, names players see in `lib/labels.ts`.
- **For every new feature, consider sound effects**, and say what you decided, even if it's "silent".
- When a rule or a look changes, update `docs/spec.md` or `docs/UI.md` in the same change, and the feature's summary if it's no longer true.
- Where a document and the code disagree, say so.
