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
import { SOUND } from "../../../../lib/story/milestones";

const schema = z.object({ music: z.literal(true), effects: z.literal(true) });

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/story/sound", requestId);
  try {
    schema.parse(await request.json());
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 401, reason: "unauthorized" });
      return jsonError("Unauthorized", 401, requestId);
    }
    const user = await prismaStore.getOrCreateUser(isGuest, userId);
    const added = await prismaStore.addStoryEntries(user.id, [SOUND], new Date());
    span.ok({ status: 200, isGuest });
    return jsonOk({ awarded: added === 1 }, requestId);
  } catch (err) {
    span.error(err);
    return jsonThrown(err, requestId);
  }
}
