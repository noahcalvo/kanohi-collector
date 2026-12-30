import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { friendsPayload } from "../../lib/friends/list";
import { friendInvite } from "../../lib/friends/service";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";
import { FriendsClient } from "./components/FriendsClient";

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: { code?: string | string[] };
}) {
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  const actor = { isGuest, userId };
  const [code] = [searchParams.code].flat();
  const friends = await friendsPayload(actor);
  return (
    <FriendsClient
      initialFriends={friends}
      invite={code === undefined ? undefined : await friendInvite(actor, code)}
      requestedAfter={cookies().get(LAST_CHANGE_COOKIE)?.value}
    />
  );
}
