"use client";

import { heldHome, holdAccount, holdMe, holdStatus, holdTutorialOver } from "../lib/heldData";
import { createScreen } from "./createScreen";
import { HomeClient, type HomeClientProps } from "./HomeClient";

export const HomeScreen = createScreen<HomeClientProps>({
  held: () => {
    const home = heldHome();
    if (!home) return null;
    return {
      initialMe: home.me,
      initialStatus: home.status,
      isGuest: home.isGuest,
      requestedAfter: home.requestedAfter,
      tutorialCta: null,
    };
  },
  hold: ({ initialMe, initialStatus, isGuest, requestedAfter, tutorialCta }) => {
    holdMe(initialMe, requestedAfter);
    holdStatus(initialStatus, requestedAfter);
    holdAccount({ isGuest });
    holdTutorialOver(tutorialCta === null);
  },
  render: (data) => <HomeClient {...data} />,
});
