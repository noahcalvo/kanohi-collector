import {
  getRequestId,
  jsonError,
  jsonOk,
  jsonThrown,
  startRouteSpan,
} from "../../../../../lib/api/routeUtils";
import { getUserId } from "../../../../../lib/auth";
import { saveSet } from "../../../../../lib/company/savedSets";
import { placeFrom } from "../../../../../lib/company/sets";

/** Saves what the whole company wears now. */
export async function POST(request: Request, { params }: { params: { place: string } }) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/company/sets/[place]", requestId);
  try {
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 401, reason: "unauthorized" });
      return jsonError("Unauthorized", 401, requestId);
    }
    const place = placeFrom(params.place);
    if (place === null) {
      span.ok({ status: 400, reason: "unknown_place" });
      return jsonError("Unknown place", 400, requestId);
    }
    await saveSet(isGuest, userId, place);
    span.ok({ status: 200, isGuest });
    return jsonOk({ ok: true }, requestId);
  } catch (err) {
    span.error(err);
    return jsonThrown(err, requestId);
  }
}
