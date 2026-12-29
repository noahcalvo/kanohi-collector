# Kanohi Collector 🛡️

*A Bionicle “Kanohi” mask collector game*
[Live Demo](https://kanohi-collector.vercel.app) 🚀

Welcome! This project is a passive BIONICLE **Kanohi mask collection game**—in the spirit of classic Bionicle fandom and geekery.([GitHub][2])

---

## 📌 What It Does

Kanohi Collector is a web app that lets users:

* Discover masks via packs
* Track what you’ve collected
* Apply buffs and level up with duplicates
* Persist state (DB + cookies)
* View your collection and settings

It combines a **game-like loop** with **collection tracking mechanics** for pure geek joy.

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

Focus for now: pack logic, rarity distribution, equip constraints. More tests (stats, concurrency guards) coming. ([GitHub][5])

---

## 📦 API Endpoints (App Router)

| Route                           | Method | Purpose                     |
| ------------------------------- | ------ | --------------------------- |
| `/api/packs/status`             | GET    | Pack readiness & pity state |
| `/api/packs/open`               | POST   | Open or look into a pack    |
| `/api/packs/gift`               | POST   | Open a gift pack            |
| `/api/me`                       | GET    | User summary                |
| `/api/company/{character}/wear` | POST   | Put a mask on someone       |
| `/api/story/seen`               | POST   | Mark scenes as shown        |

These give you programmatic access to core interactions for UI or automation.

---

## 🧠 How It Works (Quick Concept)

* **Pity**: Guarantee a rare after X pulls
* **Discovery rerolls**: Roll up to N times for different stuff
* **Duplicates**: Turn into levels/buffs
* **Cooldowns**: Timed pack openings

Think of it like a collector’s gacha with purpose.

---

## 🤝 Contributing

Love Bionicle? 🧱 Got ideas?

We welcome contributions! Please:

1. Fork the repo
2. Create a feature branch
3. Add tests for new behavior
4. Open a PR with clear motivation

👉 *Even small grammar fixes help engagement.*

---

## 🧾 License

MIT © Noah Calvo

---

If you want, I can also generate sample GIFs + badges to embed or automatically hook up GitHub Actions for readme freshness.

[1]: https://docs.github.com/en/repositories/creating-and-managing-repositories/best-practices-for-repositories?utm_source=chatgpt.com "Best practices for repositories - GitHub Docs"
[2]: https://github.com/noahcalvo?utm_source=chatgpt.com "noahcalvo (Noah Calvo) · GitHub"
[3]: https://blog.beautifulmarkdown.com/10-github-readme-examples-that-get-stars?utm_source=chatgpt.com "10 GitHub README Examples That Get Stars: A Developer's Guide to ..."
[4]: https://kanohicollector.com/?utm_source=chatgpt.com "Kanohi Collector | Track your masks!"
[5]: https://github.com/noahcalvo/kanohi-collector "GitHub - noahcalvo/kanohi-collector: A Bionicle \"Kanohi\" mask collector game"
[6]: https://www.freecodecamp.org/news/how-to-write-a-good-readme-file/?utm_source=chatgpt.com "How to Write a Good README File for Your GitHub Project"
[7]: https://github.com/matiassingers/awesome-readme?utm_source=chatgpt.com "GitHub - matiassingers/awesome-readme: A curated list of awesome READMEs"
