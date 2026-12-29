import { z } from "zod";
import {
  getRequestId,
  jsonError,
  jsonOk,
  jsonThrown,
  startRouteSpan,
} from "../../../../lib/api/routeUtils";
import { getUserId } from "../../../../lib/auth";
import { prismaStore } from "../../../../lib/store/prismaStore";
import { finishScenes } from "../../../../lib/story/seen";

const schema = z.object({ keys: z.array(z.string()).max(100) });

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/story/seen", requestId);
  try {
    const { keys } = schema.parse(await request.json());
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 401, reason: "unauthorized" });
      return jsonError("Unauthorized", 401, requestId);
    }
    const user = await prismaStore.getOrCreateUser(isGuest, userId);
    await finishScenes(user.id, keys, prismaStore);
    span.ok({ status: 200, isGuest });
    return jsonOk({ ok: true }, requestId);
  } catch (err) {
    span.error(err);
    return jsonThrown(err, requestId);
  }
}
