import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  getRequestId,
  jsonError,
  jsonOk,
  jsonThrown,
  startRouteSpan,
} from "../../../../lib/api/routeUtils";
import { getUserId } from "../../../../lib/auth";
import { prisma } from "../../../../lib/db/prisma";
import { openTimePayload } from "../../../../lib/packs/service";

const schema = z.object({ client_request_id: z.string().uuid() });

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const span = startRouteSpan("POST /api/packs/time", requestId);
  try {
    const { client_request_id: clientRequestId } = schema.parse(await request.json());
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 401, reason: "unauthorized" });
      return jsonError("Unauthorized", 401, requestId);
    }
    const result = await prisma.$transaction((tx: Prisma.TransactionClient) =>
      openTimePayload(tx, { isGuest, userId }, { clientRequestId, requestId }),
    );
    span.ok({ status: 200, isGuest });
    return jsonOk(result, requestId);
  } catch (err) {
    span.error(err);
    return jsonThrown(err, requestId);
  }
}
