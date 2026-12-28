import { getRequestId, jsonError } from "../../../../../lib/api/routeUtils";

/** Only a page opened before the company arrived still asks for this. */
export async function POST(request: Request) {
  return jsonError(
    "Kanohi Collector has changed. Reload the page to go on.",
    410,
    getRequestId(request),
  );
}
