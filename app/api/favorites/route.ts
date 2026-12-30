import { z } from "zod";
import { getRequestId, jsonError, jsonOk, startRouteSpan } from "../../../lib/api/routeUtils";
import { getUserId } from "../../../lib/auth";
import { saveFavorites } from "../../../lib/saveFavorites";

const schema = z
  .object({
    common: z.string().nullable().optional(),
    rare: z.string().nullable().optional(),
  })
  .strict();

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/favorites", requestId);
  try {
    const change = schema.parse(await request.json());
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 400, reason: "missing_user" });
      return jsonError("No userId found in save favorites", 400, requestId);
    }
    const favorites = await saveFavorites(isGuest, userId, change);
    span.ok({ status: 200, isGuest });
    return jsonOk({ favorites }, requestId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    span.error(err, { status: 400 });
    return jsonError(message, 400, requestId);
  }
}
