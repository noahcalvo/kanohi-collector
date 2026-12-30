# Kanohi Collector 🛡️

*A game about collecting the masks of BIONICLE*
[Live Demo](https://kanohi-collector.vercel.app) 🚀

> You have returned to an island you don't remember, but which remembers you.
>
> There is no hurry. The ocean is warm. The villages are alive. Somewhere in the mist, old friends are waiting.
>
> As you collect the masks of Mata Nui, you rediscover its legends, its people, and eventually yourself.

---

## 📌 What It Does

You open packs of masks, a few a day. Each mask comes in several colors and grows stronger as you find it again. Masks in someone's color bring them to you: six Toa and six Turaga, who come to trust you and lend you their full power. The Chronicle writes your story down as you go, and nothing in it expires.

What the game should feel like, and why, is in [`docs/IDENTITY.md`](docs/IDENTITY.md). It gives away where the story goes, so play first if you'd rather find out.

---

## 📸 Assets

View my mask pixel art in [`art/masks`](art/masks), and every color of it in `public/masks`

<p align="center">
  <img src="docs/media/claim-rare-mask.gif" alt="Claim Rare Mask" width="45%" />
  <img src="docs/media/open-bonus-pack.gif" alt="Open Bonus Pack" width="45%" />
</p>


---

## 🚀 Features

* 🔄 Pack opening with rarity math + pity system
* 📊 Discovery rerolls (todo)
* 🏝️ Toa and Turaga who join you, each wearing a mask from your collection
* ⚡ Mask powers that grow as they come to trust you
* 📖 A Chronicle of your own story, and a crab that brings packs for its big moments
* 🔭 X-ray looks into a pack with Kopaka's Akaku, to keep it or swap it
* 🌊 Optional ambient island music, generated in the browser
* 🔊 Sound effects for equipping, opening packs and unlocks, generated the same way (`yarn sounds:page` builds a page to hear them on)
* 💾 Persistent storage with Prisma & Postgres
* 🧪 Test coverage with Vitest

---

## 🧠 Architecture Overview

* **Next.js** frontend & server logic
* **Prisma** + PostgreSQL for state
* **Vitest** for core logic tests
* Client cookie fallback (for WebGL flavor)

---

## 🛠️ Quick Start

1. **Clone the repo**

   ```bash
   git clone https://github.com/noahcalvo/kanohi-collector.git
   cd kanohi-collector
   ```

2. **Install dependencies**

   ```bash
   yarn install
   ```

3. **Configure environment**

   ```bash
   cp .env.example .env.local
   # Add your Clerk auth keys, from the Vercel env vars
   # Add DATABASE_URL, for a Postgres of your own. The one in Vercel is the live database.
   ```

4. **Create the tables**

   ```bash
   yarn prisma:generate
   npx prisma db push
   ```

5. **Run dev server**

   ```bash
   yarn dev
   ```

6. **Browse 👉**

   ```
   http://localhost:3000
   ```

---

## 🗄️ Changing the database

1. Edit `prisma/schema.prisma`, and add a file `prisma/<what-it-does>.sql` that makes the same change to a database that has players in it. Prefer changes that only add, so the site that's live keeps working in between.
2. Open a pull request. The `Test` job builds a throwaway database from main's schema, runs the new SQL file on it, and fails if the result doesn't match `schema.prisma`.
3. Before merging, run the file on the live database: in Vercel, open **Storage**, then the Neon database, then **Open in Neon**. Paste the file into the **SQL Editor** and run it on the production branch.
4. Merge. Vercel deploys the code that needs it.

If you merge before running the file, the production build stops and names what's missing, and the old version stays live. Run the file, then redeploy from Vercel. `scripts/check-database.ts` does this in every build, but it only warns in previews. It looks for missing tables, columns and enum values, not indexes or column types.

Never run `prisma db push`, `prisma migrate dev` or `prisma migrate reset` on the live database, as they can drop data. Vercel gives previews the same `DATABASE_URL` as the live site, so what you do in a preview happens to real players.

Don't roll the live site back to a version from before [pull request 57](https://github.com/noahcalvo/kanohi-collector/pull/57), and don't open older previews with a real account. Those versions can't open Home for a player whose saved data is newer than they are.

---

## 🧪 Testing

Vitest is configured to cover the critical game mechanics.

```bash
npm test
```

The `tests/*.db.test.ts` files need a real Postgres, so they are skipped unless `TEST_DATABASE_URL` is set. The `Test` job runs them on every pull request. To run them yourself, use a throwaway database on this computer, as they leave test players behind:

```bash
export TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kanohi_test
DATABASE_URL=$TEST_DATABASE_URL npx prisma db push --skip-generate
npm test
```

Focus for now: pack logic, rarity distribution, equip constraints. More tests (stats, concurrency guards) coming.

---

## 📦 API Endpoints (App Router)

| Route                           | Method | Purpose                     |
| ------------------------------- | ------ | --------------------------- |
| `/api/packs/status`             | GET    | Pack readiness & pity state |
| `/api/packs/open`               | POST   | Open or look into a pack    |
| `/api/packs/gift`               | POST   | Open a gift pack            |
| `/api/me`                       | GET    | User summary                |
| `/api/company/{character}/wear` | POST   | Put a mask on someone       |
| `/api/story/seen`               | POST   | Mark scenes, lessons shown  |

These give you programmatic access to core interactions for UI or automation.

---

## 🧠 How It Works (Quick Concept)

* **Pity**: Guarantee a rare after X pulls
* **Discovery rerolls**: Roll up to N times for different stuff
* **Duplicates**: Turn into levels/buffs
* **Cooldowns**: Timed pack openings

---

## 🤝 Contributing

Love Bionicle? 🧱 Got ideas?

Start with [`AGENTS.md`](AGENTS.md), which is for people too, and [`docs/IDENTITY.md`](docs/IDENTITY.md). Then:

1. Fork the repo
2. Create a feature branch
3. Add tests for new behavior
4. Open a PR with clear motivation

👉 *Even small grammar fixes help engagement.*

---

## 🧾 License

MIT © Noah Calvo
