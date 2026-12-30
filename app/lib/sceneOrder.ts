import type { Scene } from "../../lib/types";

/**
 * Arrivals take the whole page, and so does the title a region gives you. Full power is a card
 * on Home. The ferry has the page to itself once nobody else waits, and so does a memory,
 * after it.
 */
export function sceneOrder(waiting: Scene[]): { arrivals: Scene[]; card: Scene | null } {
  const of = (...kinds: Scene["kind"][]) => waiting.filter(({ kind }) => kinds.includes(kind));
  const arrivals = of("gathering", "arrival", "ally");
  const card = of("full-power")[0] ?? null;
  const alone = arrivals.length === 0 && card === null;
  return { arrivals: alone ? of("ferry", "memory").slice(0, 1) : arrivals, card };
}
