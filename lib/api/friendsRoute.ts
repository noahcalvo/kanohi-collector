import { ZodError } from "zod";
import { getUserId } from "../auth";
import type { PackActor } from "../packs/service";
import { getRequestId, jsonError, jsonOk, jsonThrown, startRouteSpan } from "./routeUtils";

/**
 * Answers a request about friends with what `work` gives. An error keeps its words only if it
 * was thrown on purpose, with a status: any other could be the database's, which can hold a
 * player's id. A 400 is never used, as a page takes that for a change that may have been saved.
 */
export async function friendsRoute<T>(
  request: Request,
  name: string,
  work: (actor: PackActor) => Promise<T>,
): Promise<Response> {
  const requestId = getRequestId(request);
  const span = startRouteSpan(name, requestId);
  try {
    const { userId, isGuest } = await getUserId();
    if (!userId) {
      span.ok({ status: 401, reason: "unauthorized" });
      return jsonError("Unauthorized", 401, requestId);
    }
    const result = await work({ isGuest, userId });
    span.ok({ status: 200, isGuest });
    return jsonOk(result, requestId);
  } catch (err) {
    span.error(err);
    if (err instanceof ZodError || err instanceof SyntaxError) {
      return jsonError("Bad request", 409, requestId, { code: "BAD_REQUEST" });
    }
    if (err instanceof Error && "statusCode" in err) return jsonThrown(err, requestId);
    return jsonError("Something went wrong.", 500, requestId);
  }
}
