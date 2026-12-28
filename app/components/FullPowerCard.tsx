import { FULL_POWER, fullPowerLine } from "../../lib/story/text";
import type { CompanyMember, Scene } from "../../lib/types";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";

/** A friend who has just come to trust you with their full power. */
export function FullPowerCard({
  scene,
  company,
  onDismiss,
}: {
  scene: Scene;
  company: CompanyMember[];
  onDismiss: () => void;
}) {
  const [id] = scene.characters;
  if (!id || id === "you") return null;
  const worn = company.find((member) => member.character === id)?.worn ?? null;
  return (
    <section
      role="status"
      className="card mx-auto flex max-w-xl animate-reveal-fade items-center gap-4 p-4 md:p-5"
    >
      <CharacterHead character={id} worn={worn} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-relaxed text-slate-800 text-pretty">{FULL_POWER[id]}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-emerald-700">{fullPowerLine(id)}</p>
          <Button variant="secondary" size="sm" onClick={onDismiss}>
            Continue
          </Button>
        </div>
      </div>
    </section>
  );
}
