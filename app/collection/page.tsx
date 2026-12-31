import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { mePayload } from "../../lib/engine";
import { PageData } from "../components/createScreen";
import type { HeldPlayer } from "../lib/heldData";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";

// Revalidate every 60 seconds for dynamic data
export const revalidate = 60;

export default async function CollectionPage() {
  // Fetch data on the server
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  return (
    <PageData<HeldPlayer>
      data={{
        me: await mePayload(isGuest, userId),
        isGuest,
        requestedAfter: cookies().get(LAST_CHANGE_COOKIE)?.value,
      }}
    />
  );
}
