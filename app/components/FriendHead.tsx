import type { EyeColor } from "../../lib/company/eyeColors";
import type { FriendWorn } from "../../lib/types";
import { CharacterHead } from "./CharacterHead";
import { PlayerEyes } from "./PlayerEyes";
import { UndiscoveredShape } from "./UndiscoveredMasks";

const SIZES = { xs: "w-14 p-1", xl: "w-36 p-3" };

/** A friend in the mask they wear. One you haven't found is only a gray shape. */
export function FriendHead({ worn, eyeColor, size }: {
  worn: FriendWorn;
  eyeColor: EyeColor;
  size: keyof typeof SIZES;
}) {
  if (worn.kind === "hidden") {
    return (
      <span className={`block shrink-0 ${SIZES[size]}`}>
        <UndiscoveredShape />
      </span>
    );
  }
  return (
    <PlayerEyes.Provider value={eyeColor}>
      <CharacterHead character="you" worn={worn.kind === "old" ? null : worn} size={size} />
    </PlayerEyes.Provider>
  );
}
