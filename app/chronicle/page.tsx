import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { mePayload } from "../../lib/engine";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";
import { ChronicleClient } from "./components/ChronicleClient";

export default async function ChroniclePage() {
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  return (
    <ChronicleClient
      initialMe={await mePayload(isGuest, userId)}
      requestedAfter={cookies().get(LAST_CHANGE_COOKIE)?.value}
    />
  );
}
