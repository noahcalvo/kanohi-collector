import { friendsRoute } from "../../../../lib/api/friendsRoute";
import { removeFriend } from "../../../../lib/friends/service";

/** `id` is the friendship's, never a player's. */
export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  return friendsRoute(request, "DELETE /api/friends/[id]", async (actor) => {
    await removeFriend(actor, params.id);
    return { ok: true };
  });
}
