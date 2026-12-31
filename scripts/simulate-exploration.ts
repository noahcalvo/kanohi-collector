/**
 * Pacing of the proposed exploration of Mata Nui, against the game as it is.
 *
 *   npx vite-node scripts/simulate-exploration.ts -- --players 200 --seed mata-nui
 *
 * Everything stays in memory: it never reads or writes a database. The same seed and number of
 * players give the same tables, however many processes share the work.
 */
import { spawn } from "node:child_process";
import { cpus } from "node:os";
import { rememberComparisons } from "./exploration/fastCompare";
import { packsToLastFind } from "./exploration/lastFind";
import {
  CEILINGS,
  LAST_FIND_RULES,
  LOOKS,
  MODES,
  PAIR_CASES,
  PAIR_PLACES,
  RETURNS,
  SCENARIOS,
  rareShare,
  runLastFind,
  runPair,
  runReturns,
  runScenario,
  type RunRow,
  type StartRow,
} from "./exploration/scenarios";

interface Job {
  kind: "scenario" | "returns" | "pair" | "last";
  index: number;
  from: number;
  to: number;
}
type ScenarioRow = { start: StartRow; runs: RunRow[] };

const CHUNK = 50;
const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? undefined : args[at + 1];
};
const players = Number(option("players") ?? 200);
const seed = option("seed") ?? "mata-nui";
const LAST_FIND_TRIALS = 4000;

async function work({ kind, index, from, to }: Job): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let i = from; i < to; i += 1) {
    const id = `${seed}:${i}`;
    if (kind === "scenario") rows.push(await runScenario(SCENARIOS[index], id));
    if (kind === "returns") rows.push(await runReturns(RETURNS[index], id));
    if (kind === "last") rows.push(await runLastFind(LAST_FIND_RULES[index], id));
    if (kind === "pair") {
      rows.push(await runPair(Math.floor(index / PAIR_PLACES.length), index % PAIR_PLACES.length, id));
    }
  }
  return rows;
}

function inChild(job: Job): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "node_modules/.bin/vite-node",
      ["scripts/simulate-exploration.ts", "--", "--seed", seed, "--job", JSON.stringify(job)],
      { stdio: ["ignore", "pipe", "inherit"] },
    );
    let output = "";
    child.stdout.on("data", (data) => (output += data));
    child.on("close", (code) =>
      code === 0 ? resolve(JSON.parse(output)) : reject(new Error(`${JSON.stringify(job)} failed`)),
    );
  });
}

/** Every job's rows in order, a few processes at a time. */
async function runAll(jobs: Job[]): Promise<Map<string, unknown[]>> {
  const done: unknown[][] = [];
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next;
      next += 1;
      done[i] = await inChild(jobs[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 2) }, worker));
  const rows = new Map<string, unknown[]>();
  jobs.forEach(({ kind, index }, i) => {
    const key = `${kind}:${index}`;
    rows.set(key, [...(rows.get(key) ?? []), ...done[i]]);
  });
  return rows;
}

const jobsFor = (kind: Job["kind"], count: number, total: number, chunk: number): Job[] =>
  Array.from({ length: count }, (_, index) =>
    Array.from({ length: Math.ceil(total / chunk) }, (_, i) => ({
      kind,
      index,
      from: i * chunk,
      to: Math.min(total, (i + 1) * chunk),
    })),
  ).flat();

// --- tables ---

/** Null sorts last: longer than anyone was followed. */
function percentile(values: (number | null)[], part: number): string {
  const sorted = values.map((value) => value ?? Infinity).sort((a, b) => a - b);
  const value = sorted[Math.ceil(part * sorted.length) - 1];
  return value === Infinity ? "over 6000" : String(Math.round(value));
}
const both = (values: (number | null)[]) => `${percentile(values, 0.5)} / ${percentile(values, 0.9)}`;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const percent = (part: number) => `${Math.round(part * 100)}%`;
const shares = (rows: number[][]) => rows[0].map((_, i) => percent(mean(rows.map((row) => row[i])))).join(" / ");

function table(title: string, head: string[], rows: string[][]) {
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  console.log(`\n### ${title}\n\n${line(head)}\n${line(head.map((_, i) => (i === 0 ? "---" : "---:")))}`);
  rows.forEach((row) => console.log(line(row)));
}

async function main() {
  const started = Date.now();
  const rows = await runAll([
    ...jobsFor("scenario", SCENARIOS.length, players, CHUNK),
    ...jobsFor("returns", RETURNS.length, players, CHUNK),
    ...jobsFor("pair", PAIR_CASES.length * PAIR_PLACES.length, players, players),
    ...jobsFor("last", LAST_FIND_RULES.length, LAST_FIND_TRIALS, LAST_FIND_TRIALS),
  ]);
  const get = <T>(kind: Job["kind"], index: number) => rows.get(`${kind}:${index}`) as T[];
  console.log(`Seed ${seed}, ${players} players in each scenario. Median / 90th percentile.`);

  table(
    `The last find: calculated, and drawn ${LAST_FIND_TRIALS} times`,
    ["Rule", "Calculated", "Drawn", "Rare per slot"],
    LAST_FIND_RULES.map((rules, i) => {
      const { median, p90 } = packsToLastFind(rules);
      const share = rules === "current" ? "" : `${(rareShare(rules, 200_000, seed) * 100).toFixed(2)}%`;
      return [rules, `${median} / ${p90}`, both(get<number>("last", i)), share];
    }),
  );

  const scenarios = SCENARIOS.map(({ name }, i) => ({ name, rows: get<ScenarioRow>("scenario", i) }));
  table(
    "When exploration starts",
    ["Scenario", "Day of the sixth alliance", "Packs by then", "Common sides complete", "Rares of 36", "Villages finished", "Common levels of 60", "Rare levels of 30"],
    scenarios.map(({ name, rows: list }) => {
      const of = (read: (start: StartRow) => number) => both(list.map(({ start }) => read(start)));
      return [
        name,
        of((s) => s.day),
        of((s) => s.packs),
        of((s) => s.commonSides),
        of((s) => s.rares),
        of((s) => s.villages),
        of((s) => s.levels[0]),
        of((s) => s.levels[1]),
      ];
    }),
  );
  const sides = [0, 1, 2, 3, 4, 5, 6];
  table(
    "Players by Common sides complete when exploration starts",
    ["Scenario", ...sides.map(String)],
    scenarios.map(({ name, rows: list }) => [
      name,
      ...sides.map((side) => percent(mean(list.map(({ start }) => (start.commonSides === side ? 1 : 0))))),
    ]),
  );

  const perMode = (title: string, head: string[], cells: (runs: RunRow[], starts: StartRow[]) => string[]) =>
    table(
      title,
      ["Scenario", "Rules", ...head],
      scenarios.flatMap(({ name, rows: list }) =>
        MODES.map((mode, m) => [name, mode.name, ...cells(list.map(({ runs }) => runs[m]), list.map(({ start }) => start))]),
      ),
    );
  const after = (runs: RunRow[], key: string, unit: 0 | 1) => both(runs.map((run) => run.after[key]?.[unit] ?? null));
  perMode(
    "Villages, after the start",
    ["First: packs", "First: days", "Sixth: packs", "Sixth: days"],
    (runs) => [after(runs, "villages:1", 0), after(runs, "villages:1", 1), after(runs, "villages:6", 0), after(runs, "villages:6", 1)],
  );
  perMode(
    "Full power and Golden Masks, packs after the start",
    ["First Toa at full power", "All twelve residents at full power", "First Golden Mask", "Sixth Golden Mask"],
    (runs) => ["full-toa:1", "full-all", "golden:1", "golden:6"].map((key) => after(runs, key, 0)),
  );
  LOOKS.forEach((look, i) =>
    perMode(
      `${look} packs after the start`,
      ["Villages finished", "Rares drawn", "Common levels", "Rare levels", "Hidden finds at the start: Jaller / Onepu / Maku", "Hidden finds by now"],
      (runs, starts) => [
        both(runs.map((run) => run.looks[i].villages)),
        both(runs.map((run) => run.looks[i].rares)),
        both(runs.map((run) => run.looks[i].levels[0])),
        both(runs.map((run) => run.looks[i].levels[1])),
        shares(starts.map((start) => start.hidden)),
        shares(runs.map((run) => run.looks[i].hidden)),
      ],
    ),
  );
  table(
    "A village's own pair when it's finished, with the search and no promotion",
    ["Scenario", "Pairs already full", "Protodermis left if not", "Company bonus over +100%"],
    scenarios.map(({ name, rows: list }) => {
      const pairs = list.flatMap(({ runs }) => runs[1].pairs);
      const open = pairs.filter(({ protodermisLeft }) => protodermisLeft > 0);
      return [
        name,
        pairs.length === 0 ? "none finished after the start" : percent(1 - open.length / pairs.length),
        open.length === 0 ? "" : both(open.map(({ protodermisLeft }) => protodermisLeft)),
        pairs.length === 0 ? "" : percent(mean(pairs.map(({ bonus }) => (bonus > 1 ? 1 : 0)))),
      ];
    }),
  );

  table(
    "Packs after the sixth alliance until every mask is full, by the pair's ceiling",
    ["Player", ...CEILINGS.map(({ name }) => name)],
    RETURNS.map(({ name }, i) => {
      const list = get<(number | null)[]>("returns", i);
      return [name, ...CEILINGS.map((_, c) => both(list.map((row) => row[c])))];
    }),
  );
  table(
    "Packs in one finished village until its masks are full, from level one with fixed powers",
    ["Company", "Place", "Kaukau", "Rau", "All six Rares", "All six Commons"],
    PAIR_CASES.flatMap(({ name }, c) =>
      PAIR_PLACES.map((place, p) => {
        const list = get<number[]>("pair", c * PAIR_PLACES.length + p);
        return [name, place.name, ...[0, 1, 2, 3].map((goal) => both(list.map((row) => row[goal])))];
      }),
    ),
  );
  console.error(`${Math.round((Date.now() - started) / 1000)} s`);
}

rememberComparisons();
const job = option("job");
if (job) work(JSON.parse(job)).then((rows) => process.stdout.write(JSON.stringify(rows)));
else main();
