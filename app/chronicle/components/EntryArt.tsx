import { masks as maskDefs } from "../../../lib/staticData";
import type { CharacterId, MePayload, Rarity } from "../../../lib/types";
import { CharacterHead } from "../../components/CharacterHead";
import { ColoredMask, maskShapeStyle } from "../../components/ColoredMask";

type Owned = Pick<MePayload, "company" | "collection">;

/** Who or what an entry is about, as it looks now. The words next to it say the same. */
export function EntryArt({ entryKey, owned }: { entryKey: string; owned: Owned }) {
  const [kind, id] = entryKey.split(":");
  switch (kind) {
    case "joined":
    case "full": {
      const worn = owned.company.find(({ character }) => character === id)?.worn ?? null;
      return <CharacterHead character={id as CharacterId} worn={worn} size="fill" />;
    }
    case "level":
    case "colors":
      return <MaskNow maskId={id} owned={owned} />;
    default:
      return <Six rarity={entryKey === "all-commons" ? "COMMON" : "RARE"} owned={owned} />;
  }
}

/** A mask in the color the player picked for it, or only its shape if it's still missing. */
function MaskNow({ maskId, owned }: { maskId: string; owned: Owned }) {
  const mask = owned.collection.find((m) => m.mask_id === maskId && m.owned_count > 0);
  if (!mask) {
    return (
      <span
        className="block aspect-square w-full bg-slate-300"
        style={maskShapeStyle(maskId)}
      />
    );
  }
  return (
    <ColoredMask
      maskId={maskId}
      color={mask.equipped_color}
      transparent={mask.transparent}
      alt=""
      className="aspect-square w-full"
    />
  );
}

function Six({ rarity, owned }: { rarity: Rarity; owned: Owned }) {
  return (
    <div className="grid grid-cols-3 gap-0.5">
      {maskDefs
        .filter((def) => def.base_rarity === rarity)
        .map((def) => (
          <MaskNow key={def.mask_id} maskId={def.mask_id} owned={owned} />
        ))}
    </div>
  );
}
