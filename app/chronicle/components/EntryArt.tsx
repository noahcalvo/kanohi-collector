import { displayColor, portraitMask } from "../../../lib/portraits";
import { masks as maskDefs } from "../../../lib/staticData";
import { CROSSING } from "../../../lib/story/ferry";
import { NAMING_DAY } from "../../../lib/story/memories";
import { allyFor } from "../../../lib/story/milestones";
import type { CharacterId, MePayload, Rarity } from "../../../lib/types";
import { CharacterHead } from "../../components/CharacterHead";
import { ColoredMask, maskShapeStyle } from "../../components/ColoredMask";
import { Crab } from "../../components/Crab";
import { MaskAct } from "../../components/MaskAct";

type Owned = Pick<MePayload, "company" | "collection">;

export function EntryArt({
  entryKey,
  owned,
  written = false,
}: {
  entryKey: string;
  owned: Owned;
  /** It has happened, so a mask shows what it can do. Otherwise it's still a goal. */
  written?: boolean;
}) {
  const [kind, id] = entryKey.split(":");
  switch (kind) {
    case "ally": {
      const { toa, turaga } = allyFor(entryKey)!;
      return (
        <div className="flex items-center">
          {[toa, turaga].map(({ id }) => (
            <div key={id} className="w-1/2">
              <HeadNow id={id} owned={owned} />
            </div>
          ))}
        </div>
      );
    }
    case "full":
    case "joined":
      return <HeadNow id={id as CharacterId} owned={owned} />;
    case "ferry":
      // She's away in the morning.
      return <HeadNow id={entryKey === CROSSING ? "you" : "nokama"} owned={owned} />;
    case "memory":
      // It was before any of your masks. The crab is wider than a phone's column, which would
      // squash it: let out, it spills over both sides evenly and keeps its pixels whole.
      return entryKey === NAMING_DAY ? (
        <div className="flex justify-center">
          <Crab size="lg" className="max-w-none" />
        </div>
      ) : (
        <CharacterHead character="you" worn={null} size="fill" />
      );
    case "level":
    case "colors": {
      const mask = owned.collection.find(({ mask_id }) => mask_id === id);
      return written && mask ? (
        <MaskAct maskId={id} color={displayColor(mask)} />
      ) : (
        <MaskNow maskId={id} owned={owned} />
      );
    }
    default:
      return <Six rarity={entryKey === "all-commons" ? "COMMON" : "RARE"} owned={owned} />;
  }
}

function HeadNow({ id, owned }: { id: CharacterId; owned: Owned }) {
  const member = owned.company.find(({ character }) => character === id);
  const worn = member ? portraitMask(member, owned.collection) : null;
  return <CharacterHead character={id} worn={worn} size="fill" />;
}

/** A mask in its preferred color, or only its shape if it's still missing. */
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
      color={displayColor(mask)}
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
