import { z } from "zod";
import {
  getRequestId,
  jsonError,
  jsonOk,
  jsonThrown,
  startRouteSpan,
} from "../../../../../../lib/api/routeUtils";
import { getUserId } from "../../../../../../lib/auth";
import { wearSet } from "../../../../../../lib/company/savedSets";
import { placeFrom } from "../../../../../../lib/company/sets";

const schema = z.object({ confirm_pack_trim: z.boolean().optional() });

/** Puts a saved set on everyone. */
export async function POST(request: Request, { params }: { params: { place: string } }) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/company/sets/[place]/wear", requestId);
  try {
    const { confirm_pack_trim } = schema.parse(await request.json());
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
    const company = await wearSet(isGuest, userId, { place, confirmPackLoss: confirm_pack_trim });
    span.ok({ status: 200, isGuest });
    return jsonOk({ company }, requestId);
  } catch (err) {
    span.error(err);
    return jsonThrown(err, requestId);
  }
}
