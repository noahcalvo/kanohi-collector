"use client";

import { masks } from "../../../lib/staticData";
import { createScreen } from "../../components/createScreen";
import { heldPlayer, holdAccount, holdMe, type HeldPlayer } from "../../lib/heldData";
import { CollectionClient } from "./CollectionClient";

export const CollectionScreen = createScreen<HeldPlayer>({
  held: heldPlayer,
  hold: ({ me, isGuest, requestedAfter }) => {
    holdMe(me, requestedAfter);
    holdAccount({ isGuest });
  },
  render: ({ me, requestedAfter }) => (
    <CollectionClient initialMe={me} requestedAfter={requestedAfter} allMasks={masks} />
  ),
});
