import { friendsRoute } from "../../../../lib/api/friendsRoute";
import { showCode } from "../../../../lib/friends/code";
import { changeFriendCode } from "../../../../lib/friends/service";

export async function POST(request: Request) {
  return friendsRoute(request, "POST /api/friends/code", async (actor) => {
    const { code } = await changeFriendCode(actor);
    return { code: showCode(code) };
  });
}
