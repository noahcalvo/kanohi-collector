import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { mePayload } from "../../lib/engine";
import { PageData } from "../components/createScreen";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";
import type { SettingsData } from "./components/SettingsScreen";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  return (
    <PageData<SettingsData>
      data={{
        me: await mePayload(isGuest, userId),
        isGuest,
        upgrade: isGuest ? undefined : searchParams?.upgrade,
        requestedAfter: cookies().get(LAST_CHANGE_COOKIE)?.value,
      }}
    />
  );
}
