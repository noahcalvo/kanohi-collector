import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { friendsPayload } from "../../lib/friends/list";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";
import { FriendsClient } from "./components/FriendsClient";

export default async function FriendsPage() {
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  return (
    <FriendsClient
      initialFriends={await friendsPayload({ isGuest, userId })}
      requestedAfter={cookies().get(LAST_CHANGE_COOKIE)?.value}
    />
  );
}
