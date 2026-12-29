import type { Scene } from "../../lib/types";

/** Arrivals take the whole page. Everything else is a card on Home, one at a time, friends first. */
export function sceneOrder(waiting: Scene[]): { arrivals: Scene[]; card: Scene | null } {
  const of = (...kinds: Scene["kind"][]) => waiting.filter(({ kind }) => kinds.includes(kind));
  return {
    arrivals: of("gathering", "arrival"),
    card: of("full-power")[0] ?? of("ferry")[0] ?? null,
  };
}
