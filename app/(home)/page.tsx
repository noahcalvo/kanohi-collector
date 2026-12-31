import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "../../lib/auth";
import { prisma } from "../../lib/db/prisma";
import { mePayload, packStatus } from "../../lib/engine";
import { FRIEND_CODE_COOKIE } from "../../lib/friends/codeCookie";
import { friendInvite } from "../../lib/friends/service";
import { prismaStore } from "../../lib/store/prismaStore";
import { TUTORIAL_KEY } from "../../lib/tutorial/constants";
import { PageData } from "../components/createScreen";
import type { HomeClientProps } from "../components/HomeClient";
import { LAST_CHANGE_COOKIE } from "../lib/savedChanges";

// Revalidate every 60 seconds for dynamic data
export const revalidate = 60;

export default async function Home() {
  const { userId, isGuest } = await getUserId();
  if (!userId) {
    redirect("/splash");
  }

  // Parallelize independent data fetching for better performance
  const [internalUser, initialStatus, initialMe] = await Promise.all([
    prismaStore.getOrCreateUser(isGuest, userId),
    packStatus(isGuest, userId, "free_daily_v1"),
    mePayload(isGuest, userId, prismaStore, { visitsHome: true }),
  ]);

  // Show a "Resume tutorial" CTA only if a tutorial progress row exists and is unfinished.
  type TutorialProgressRow = { completedAt: Date | null } | null;
  type TutorialProgressDelegate = {
    findUnique: (args: {
      where: {
        tutorialKey_userId: {
          tutorialKey: string;
          userId: string;
        };
      };
      select: { completedAt: true };
    }) => Promise<TutorialProgressRow>;
  };
  const tutorialProgressDelegate = (
    prisma as unknown as { tutorialProgress?: TutorialProgressDelegate }
  ).tutorialProgress;
  const tutorialProgress: TutorialProgressRow = tutorialProgressDelegate
    ? await tutorialProgressDelegate.findUnique({
        where: {
          tutorialKey_userId: {
            tutorialKey: TUTORIAL_KEY,
            userId: internalUser.id,
          },
        },
        select: { completedAt: true },
      })
    : null;

  const tutorialCta: "start" | "resume" | null = !tutorialProgress
    ? "start"
    : tutorialProgress.completedAt
      ? null
      : "resume";

  // A friend's link may have been opened before the player could be asked about it.
  const friendCode = cookies().get(FRIEND_CODE_COOKIE)?.value;
  const invite =
    friendCode && !tutorialCta ? await friendInvite({ isGuest, userId }, friendCode) : null;

  return (
    <PageData<HomeClientProps>
      data={{
        initialStatus,
        initialMe,
        requestedAfter: cookies().get(LAST_CHANGE_COOKIE)?.value,
        isGuest,
        tutorialCta,
        invite,
      }}
    />
  );
}
