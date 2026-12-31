import { ApiError } from "./fetchJson";

/** Saves, and asks first if that would cost stored packs. False if the player said no. */
export async function askingAboutPacks(
  save: (confirmed: boolean) => Promise<void>,
): Promise<boolean> {
  try {
    await save(false);
  } catch (err) {
    const question = packLossQuestion(err);
    if (question === null) throw err;
    if (!window.confirm(question)) return false;
    await save(true);
  }
  return true;
}

/** What to ask before a change that would cost stored packs, or null for any other error. */
function packLossQuestion(err: unknown): string | null {
  if (!(err instanceof ApiError) || err.status !== 409) return null;
  const body = err.body as Record<string, unknown> | null;
  if (body?.code !== "PACK_STORAGE_TRIM_CONFIRM") return null;
  const excess = Number(body.excess_packs);
  return `This will reduce your pack storage to ${body.next_pack_cap}. You currently have ${body.stored_packs} packs saved.\n\nIf you continue, you'll lose ${excess} pack${excess === 1 ? "" : "s"}.`;
}
