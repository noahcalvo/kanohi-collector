import { z } from "zod";
import { friendsRoute } from "../../../lib/api/friendsRoute";
import { friendsPayload } from "../../../lib/friends/list";
import { addFriend } from "../../../lib/friends/service";

const schema = z.object({ code: z.string() });

export async function GET(request: Request) {
  return friendsRoute(request, "GET /api/friends", friendsPayload);
}

export async function POST(request: Request) {
  return friendsRoute(request, "POST /api/friends", async (actor) => {
    const { code } = schema.parse(await request.json());
    return addFriend(actor, code);
  });
}
