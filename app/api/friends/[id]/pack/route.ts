import { z } from "zod";
import { friendsRoute } from "../../../../../lib/api/friendsRoute";
import { sendFriendPack } from "../../../../../lib/friends/service";

const schema = z.object({ client_request_id: z.string().uuid() });

/** `id` is the friendship's, never a player's. */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  return friendsRoute(request, "POST /api/friends/[id]/pack", async (actor) => {
    const { client_request_id } = schema.parse(await request.json());
    await sendFriendPack(actor, params.id, client_request_id);
    return { ok: true };
  });
}
