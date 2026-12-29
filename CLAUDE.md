# Kanohi Collector

- Project rules, architecture and game numbers: `.github/copilot-instructions.md`.
- Before changing anything a player sees or hears, read `docs/UI.md`.
- **For every new feature, consider sound effects** and say what you decided, even if it's "silent". The Sound section of `docs/UI.md` says what deserves one and how to add it.
- The database in Vercel is the live one, and previews use it too. See "Changing the database" in `README.md`.
- Check a change with `npm test`, `npx tsc --noEmit` and `yarn lint`.
