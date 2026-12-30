import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { mePayload } from "../../lib/engine";
import { totalLevel } from "../../lib/friends/rules";
import { PageHeader } from "../components/PageHeader";
import { SignOutButton } from "../components/SignOutButton";
import { SettingsSound } from "../components/SoundControls";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";
import { EyeColorPicker } from "./EyeColorPicker";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }
  const me = await mePayload(isGuest, userId);
  const createdAt = me?.user?.created_at ? new Date(me.user.created_at) : null;
  const now = new Date();
  const ageDays = createdAt ? Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)) : null;

  // Set by /api/upgrade-guest when a guest collection could not be added.
  const upgrade = isGuest ? undefined : searchParams?.upgrade;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />
      <div className="card max-w-lg mx-auto">
        {upgrade === "account-has-collection" && (
          <div className="mb-4 text-yellow-800 bg-yellow-50 border border-yellow-200 rounded p-3">
            This account already has a collection, so your guest collection
            wasn&apos;t added. Sign out to go back to it.
          </div>
        )}
        {upgrade === "failed" && (
          <div className="mb-4 text-yellow-800 bg-yellow-50 border border-yellow-200 rounded p-3">
            We couldn&apos;t add your guest collection to this account.{" "}
            {/* A plain anchor: next/link could prefetch and run the upgrade. */}
            <a href="/api/upgrade-guest" className="underline">
              Try again
            </a>
          </div>
        )}
        <div className="mb-2">
          <span className="font-semibold">Account:</span>{" "}
          {isGuest ? "Guest" : "Registered"}
        </div>
        <div className="mb-2">
          <span className="font-semibold">Account age:</span>{" "}
          {createdAt ? `${ageDays} days` : "Unknown"}
        </div>
        <div className="mb-2">
          <span className="font-semibold">Level:</span> {totalLevel(me.collection)}
        </div>
        {isGuest ? (
          <div className="mt-4 text-yellow-800 bg-yellow-50 border border-yellow-200 rounded p-3">
            You are playing as a guest.{" "}
            <Link href="/sign-up" className="underline">
              Create an account
            </Link>{" "}
            to save your progress.
          </div>
        ) : (
          <div className="mt-4">
            <SignOutButton />
          </div>
        )}
      </div>
      <div className="card max-w-lg mx-auto">
        <EyeColorPicker initialMe={me} requestedAfter={cookies().get(LAST_CHANGE_COOKIE)?.value} />
      </div>
      <div className="card max-w-lg mx-auto">
        <SettingsSound awarded={me.soundAwarded} />
      </div>
    </div>
  );
}
