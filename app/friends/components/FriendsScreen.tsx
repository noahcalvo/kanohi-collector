"use client";

import { createScreen } from "../../components/createScreen";
import { heldFriends, holdFriends } from "../../lib/heldData";
import { FriendsClient, type FriendsClientProps } from "./FriendsClient";

export const FriendsScreen = createScreen<FriendsClientProps>({
  held: () => {
    const held = heldFriends();
    // Only the server knows whose link it is.
    if (!held || new URLSearchParams(window.location.search).has("code")) return null;
    return { initialFriends: held.friends, requestedAfter: held.requestedAfter };
  },
  hold: ({ initialFriends, requestedAfter }) => holdFriends(initialFriends, requestedAfter),
  render: (data) => <FriendsClient {...data} />,
});
