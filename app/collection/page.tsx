import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { mePayload } from "../../lib/engine";
import { masks } from "../../lib/staticData";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";
import { CollectionClient } from "./components/CollectionClient";

// Revalidate every 60 seconds for dynamic data
export const revalidate = 60;

export default async function CollectionPage() {
  // Fetch data on the server
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  const initialMe = await mePayload(isGuest, userId);
  const allMasks = masks;
  return (
    <CollectionClient
      initialMe={initialMe}
      requestedAfter={cookies().get(LAST_CHANGE_COOKIE)?.value}
      allMasks={allMasks}
    />
  );
}
