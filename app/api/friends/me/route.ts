import { z } from "zod";
import { friendsRoute } from "../../../../lib/api/friendsRoute";
import { showCode } from "../../../../lib/friends/code";
import { saveFriendName } from "../../../../lib/friends/service";

const schema = z.object({ name: z.string() });

export async function PATCH(request: Request) {
  return friendsRoute(request, "PATCH /api/friends/me", async (actor) => {
    const { name, code } = await saveFriendName(actor, schema.parse(await request.json()).name);
    return { name, code: showCode(code) };
  });
}
