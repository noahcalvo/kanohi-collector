import Link from "next/link";
import { totalLevel } from "../../../lib/friends/rules";
import type { MePayload } from "../../../lib/types";
import { SignOutButton } from "../../components/SignOutButton";
import { SettingsSound } from "../../components/SoundControls";
import { EyeColorPicker } from "../EyeColorPicker";

export interface SettingsDetailsProps {
  me: MePayload;
  isGuest: boolean;
  /** The change id that came with `me`, see savedChanges.ts. */
  requestedAfter: string | undefined;
  /** Set by /api/upgrade-guest when a guest collection could not be added. */
  upgrade?: string | string[];
}

export function SettingsDetails({ me, isGuest, requestedAfter, upgrade }: SettingsDetailsProps) {
  const createdAt = me?.user?.created_at ? new Date(me.user.created_at) : null;
  const now = new Date();
  const ageDays = createdAt ? Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)) : null;

  return (
    <>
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
        <EyeColorPicker initialMe={me} requestedAfter={requestedAfter} />
      </div>
      <div className="card max-w-lg mx-auto">
        <SettingsSound awarded={me.soundAwarded} />
      </div>
    </>
  );
}
