import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getRequestId, startRouteSpan } from "@/lib/api/routeUtils";
import { GUEST_COOKIE } from "@/lib/auth";
import { upgradeGuest } from "@/lib/guestUpgrade";
import { guestUpgradeStore } from "@/lib/store/guestUpgradeStore";

// Clerk sends the browser here after sign-up, so every outcome must be a page.
export async function GET(request: Request) {
	const requestId = getRequestId(request);
	const span = startRouteSpan("GET /api/upgrade-guest", requestId);

	const redirectTo = (path: string) => {
		const res = NextResponse.redirect(new URL(path, request.url));
		res.headers.set("x-request-id", requestId);
		return res;
	};

	try {
		const { userId: clerkId } = await auth();
		if (!clerkId) {
			span.ok({ status: 307, reason: "not_authenticated" });
			return redirectTo("/sign-in?redirect_url=/api/upgrade-guest");
		}

		// Read the cookie directly: getUserId() ignores it once signed in.
		const outcome = await upgradeGuest(guestUpgradeStore, {
			guestId: cookies().get(GUEST_COOKIE)?.value,
			clerkId,
		});
		span.ok({ status: 307, outcome });

		// Keep the cookie so signing out returns to the guest collection.
		if (outcome === "account_has_collection") {
			return redirectTo("/settings?upgrade=account-has-collection");
		}

		cookies().set(GUEST_COOKIE, "", { path: "/", expires: new Date(0) });
		return redirectTo("/");
	} catch (err) {
		span.error(err, { status: 307 });
		return redirectTo("/settings?upgrade=failed");
	}
}
