import { z } from "zod";
import {
  getRequestId,
  jsonError,
  jsonOk,
  jsonThrown,
  startRouteSpan,
} from "../../../../../lib/api/routeUtils";
import { getUserId } from "../../../../../lib/auth";
import { CAST } from "../../../../../lib/company/cast";
import { wearMask } from "../../../../../lib/company/wear";

const schema = z.object({
  mask_id: z.string().nullable(),
  color: z.string().optional(),
  confirm_pack_trim: z.boolean().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { character: string } },
) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/company/[character]/wear", requestId);
  try {
    const { mask_id, color, confirm_pack_trim } = schema.parse(await request.json());
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 401, reason: "unauthorized" });
      return jsonError("Unauthorized", 401, requestId);
    }
    const wearer = CAST.find(({ id }) => id === params.character);
    if (!wearer) {
      span.ok({ status: 400, reason: "unknown_character" });
      return jsonError("Unknown character", 400, requestId);
    }
    const company = await wearMask(isGuest, userId, {
      character: wearer.id,
      maskId: mask_id,
      color,
      confirmPackLoss: confirm_pack_trim,
    });
    span.ok({ status: 200, isGuest });
    return jsonOk({ company }, requestId);
  } catch (err) {
    span.error(err);
    return jsonThrown(err, requestId);
  }
}
