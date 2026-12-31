"use client";

import { createScreen } from "../../components/createScreen";
import { heldPlayer, holdAccount, holdMe, type HeldPlayer } from "../../lib/heldData";
import { SettingsDetails, type SettingsDetailsProps } from "./SettingsDetails";

export type SettingsData = HeldPlayer & Pick<SettingsDetailsProps, "upgrade">;

export const SettingsScreen = createScreen<SettingsData>({
  held: heldPlayer,
  hold: ({ me, isGuest, requestedAfter }) => {
    holdMe(me, requestedAfter);
    holdAccount({ isGuest });
  },
  render: ({ me, isGuest, requestedAfter, upgrade }) => (
    <SettingsDetails me={me} isGuest={isGuest} requestedAfter={requestedAfter} upgrade={upgrade} />
  ),
});
