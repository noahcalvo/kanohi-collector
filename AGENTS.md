# Kanohi Collector

A web game about collecting the masks of BIONICLE's first island. How it should feel comes first in this file, because it decides most of what comes after.

## The game

> You have returned to an island you don't remember, but which remembers you.
>
> There is no hurry. The ocean is warm. The villages are alive. Somewhere in the mist, old friends are waiting.
>
> As you collect the masks of Mata Nui, you rediscover its legends, its people, and eventually yourself.

| Pillar | What the player should feel |
|---|---|
| **Familiarity** | I remember this place. |
| **Wonder** | I wonder what's over there. |
| **Belonging** | These people know me. |
| **Tranquility** | I could stay here awhile. |
| **Discovery** | I never knew that about BIONICLE. |
| **Destiny** | There's something important about who I am. |
| **Playfulness** | I'd forgotten how much fun this world was. |

These words are Noah's. Don't reword them.

**The island is safe enough to call home and strange enough to spend a lifetime exploring.** Across the whole experience, though not in each passage, it is 40% peaceful sanctuary, 40% ancient mystery and 20% charming, inhabited island.

The interface is the canvas for it: clean, sterile, airy and precise. The world it presents is warm, ancient and alive.

The primary creative era is BIONICLE from 2001 to 2005.

**Read [docs/IDENTITY.md](docs/IDENTITY.md) before changing anything a player sees, hears or reads.** It holds the soul of the game, its atmosphere, what each pillar asks for, how the game talks, and what we keep from the games, books, films and toys it comes from. Know which pillar your change serves. If it works against another one, tell Noah before you build it.

## Always

- **Nothing hurries the player.** Nothing expires, nags, or punishes being away. No streaks, no limited-time events, no visible currency.
- **The player is Takua, and the game never says that name.** They are "you". Becoming Takanuva is an intentional reveal, still to be built. Until then nothing a player can read gives it away, the README included.
- **Noah approves every line of story before it ships.** The code copies approved text word for word, from `docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/`. A revision marked "for a later release" there is approved but not built, so leave the game's words alone until Noah asks for it.
- **Before revising existing prose, identify what makes the original valuable and what must survive.** Never rewrite a passage simply because it could be written differently.
- **New art is added, never swapped in.** Don't overwrite a drawing unless Noah says to replace it. The player is a Matoran, with a different head from the Toa and Turaga.
- **Players never lose anything they have:** masks, colors, levels, stored packs or gifts. If a change could cost them something, stop and ask Noah.
- **Lore is welcome, and it's checked, not remembered.** Quotes name their book or film. What a mask does in the game, its lore on the island, and its history as a LEGO toy are always told apart.

## Which document to trust

| For | Read |
|---|---|
| Soul, atmosphere, pillars, lore, voice and creative sources | [docs/IDENTITY.md](docs/IDENTITY.md) |
| Look, motion, sound and shared components | [docs/UI.md](docs/UI.md) |
| Rules of the game | [docs/spec.md](docs/spec.md). Friends, the admin routes and a 3D viewer are plans, not built. |
| Why a feature is the way it is | [docs/superpowers/specs/](docs/superpowers/specs/), one design per feature. A file named `-proposal` isn't approved, so don't build from it. |
| Keeping pages up to date after a change | [docs/CACHE_STRATEGY.md](docs/CACHE_STRATEGY.md) |
| Setup, tests and changing the database | [README.md](README.md) |
| Editing a mask | [art/masks/README.md](art/masks/README.md) |

[docs/design.md](docs/design.md) is the first handoff, from January 2026. Much of it was never built or has changed since, so don't build from it. Where a document and the code disagree, say so.

## The code

Next.js 14 (App Router), TypeScript, Tailwind, Clerk for accounts, Prisma with Postgres, and Vitest. It deploys on Vercel.

| Where | What |
|---|---|
| `app/api/` | Thin routes: check the input, call `lib/`, answer with `lib/api/routeUtils.ts` |
| `lib/engine.ts`, `lib/draw.ts`, `lib/packs/` | Opening packs and drawing masks |
| `lib/company/` | The thirteen characters, and who can wear what |
| `lib/story/` | The moments of the story, their words, and what the Chronicle may show |
| `lib/staticData.ts`, `lib/constants.ts`, `lib/types.ts` | The masks, every number in the rules, and shared types |
| `lib/labels.ts` | Names players see. Stored values never change and are never shown. |
| `lib/store/` | One interface to the player's data, with a Postgres version and one in memory for tests |

### Rules that keep players' things safe

- Draws happen on the server. The browser never sends odds, powers or results, and never learns a result early: a look into a pack shows its masks, and its colors aren't drawn until it opens.
- Opening a pack happens in one transaction, under a lock on that player's pack progress.
- Every open can safely be sent twice. The same `client_request_id` returns the same masks, from the saved pulls. A gift opens once per moment.
- Don't keep anything that has to survive a request in the server's memory.
- Change the database only the way the README describes. Previews share the live database, so what you do in one happens to real players.

### Working on it

```bash
yarn dev
yarn test
yarn lint
npx tsc --noEmit
```

- Keep rules in small pure functions in `lib/`, apart from anything that reads or saves. Test them there.
- Use the shared components and names listed in [docs/UI.md](docs/UI.md#shared-vocabulary) before writing new ones.
- **For every new feature, consider sound effects**, and say what you decided, even if it's "silent". What deserves one, and how to add it, is in [docs/UI.md](docs/UI.md#sound).
- When a rule or a look changes, update `docs/spec.md` or `docs/UI.md` in the same change.
- The `*.db.test.ts` tests are skipped without a throwaway Postgres. Pull requests run them.
