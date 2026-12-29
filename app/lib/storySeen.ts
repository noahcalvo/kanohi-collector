import { fetchJson } from "./fetchJson";
import { saveChange } from "./savedChanges";

/**
 * Saves that moments or lessons were on screen. If that fails nothing is said, and they
 * come again on the next visit.
 */
export function saveSeen(keys: string[]): void {
  saveChange(() =>
    fetchJson("/api/story/seen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys }),
    }),
  ).catch(() => {});
}
