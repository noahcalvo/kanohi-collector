import { isCompanion } from "../../lib/company/cast";
import { lessonText } from "../../lib/story/lessons";
import { FULL_POWER, fullPowerLine } from "../../lib/story/text";
import type { CompanyMember, Scene } from "../../lib/types";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { Lesson } from "./Lesson";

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
  if (!id || id === "you" || isCompanion(id)) return null;
  const worn = company.find((member) => member.character === id)?.worn ?? null;
  return (
    <section
      role="status"
      // Takes focus when the lesson in it is dismissed.
      tabIndex={-1}
      className="card mx-auto flex max-w-xl animate-reveal-fade items-center gap-4 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 md:p-5"
    >
      <CharacterHead character={id} worn={worn} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-relaxed text-slate-800 text-pretty">{FULL_POWER[id]}</p>
        <p className="mt-2 text-sm font-semibold text-emerald-700">{fullPowerLine(id)}</p>
        <Lesson id="trust" text={lessonText.trust(id)} className="mt-3" />
        <div className="mt-2 flex justify-end">
          <Button variant="secondary" size="sm" onClick={onDismiss}>
            Continue
          </Button>
        </div>
      </div>
    </section>
  );
}
