"use client";

import { createScreen } from "../../components/createScreen";
import { heldPlayer, holdAccount, holdMe, type HeldPlayer } from "../../lib/heldData";
import { ChronicleClient } from "./ChronicleClient";

export const ChronicleScreen = createScreen<HeldPlayer>({
  held: heldPlayer,
  hold: ({ me, isGuest, requestedAfter }) => {
    holdMe(me, requestedAfter);
    holdAccount({ isGuest });
  },
  render: ({ me, requestedAfter }) => (
    <ChronicleClient initialMe={me} requestedAfter={requestedAfter} />
  ),
});
