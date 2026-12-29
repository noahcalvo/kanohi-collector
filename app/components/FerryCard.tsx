import { entryText } from "../../lib/story/chronicleText";
import { CROSSING } from "../../lib/story/ferry";
import type { CompanyMember, Scene } from "../../lib/types";
import { JustAppointed } from "./Appointed";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { Passage } from "./Passage";

/** Nokama's request, or the morning you turn up to draw. */
export function FerryCard({
  scene,
  company,
  appoints,
  onDismiss,
}: {
  scene: Scene;
  company: CompanyMember[];
  /** The crossing makes you the Chronicler. It doesn't for someone who was already. */
  appoints: boolean;
  onDismiss: () => void;
}) {
  const [key] = scene.keys;
  // She's away in the morning.
  const id = key === CROSSING ? "you" : "nokama";
  const worn = company.find((member) => member.character === id)?.worn ?? null;
  return (
    <section
      role="status"
      className="card mx-auto flex max-w-xl animate-reveal-fade items-start gap-4 p-4 md:p-5"
    >
      <CharacterHead character={id} worn={worn} size="sm" />
      <div className="min-w-0 flex-1">
        <Passage text={entryText(key)} className="text-[15px]" />
        {key === CROSSING && appoints && <JustAppointed />}
        <div className="mt-3 flex justify-end">
          <Button variant="secondary" size="sm" onClick={onDismiss}>
            Continue
          </Button>
        </div>
      </div>
    </section>
  );
}
