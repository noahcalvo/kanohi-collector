import type { FriendWorn } from "../../lib/types";
import { CharacterHead } from "./CharacterHead";
import { PlayerEyes } from "./PlayerEyes";
import { UndiscoveredShape } from "./UndiscoveredMasks";

const SIZES = { xs: "w-14 p-1", xl: "w-36 p-3" };

/** A friend in the mask they wear. One you haven't found is only a gray shape. */
export function FriendHead({ worn, size }: { worn: FriendWorn; size: keyof typeof SIZES }) {
  if (worn.kind === "hidden") {
    return (
      <span className={`block shrink-0 ${SIZES[size]}`}>
        <UndiscoveredShape />
      </span>
    );
  }
  // Friends use the same head as you, but never your personal eye color.
  return (
    <PlayerEyes.Provider value={null}>
      <CharacterHead character="you" worn={worn.kind === "old" ? null : worn} size={size} />
    </PlayerEyes.Provider>
  );
}
