"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { CAST, character, isCompanion } from "../../lib/company/cast";
import type { CompanyView } from "../../lib/company/choices";
import { colorLabel, elementOf, listNames, maskName, someoneIn } from "../../lib/labels";
import { powerRows } from "../../lib/powers";
import { CHRONICLER } from "../../lib/story/chronicleText";
import type { CharacterId, CollectionMask, CompanyMember } from "../../lib/types";
import { usePopup } from "../hooks/usePopup";
import type { WearHandler, Wearing } from "../hooks/useWear";
import {
  VILLAGE,
  VILLAGES,
  VILLAGE_ELEMENT,
  VILLAGE_HEADS,
  VILLAGE_LINE,
  VILLAGE_NAME,
  YOUR_POWERS,
  YOU_BOX,
} from "../lib/companyLayout";
import { powerOf } from "../lib/companyPower";
import type { ReflectionStory } from "../lib/reflection";
import { restoreFocus } from "../lib/returnFocus";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { CharacterView } from "./CharacterView";
import { PowersSheet } from "./PowersSheet";
import { Reflection } from "./Reflection";
import { RegionSign } from "./RegionSign";
import { ShapeInTheMist } from "./ShapeInTheMist";

const REGIONS = CAST.filter((c) => c.kind === "toa").map((c) => c.region!);
const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60";
const PRESS = `transition duration-300 ease-out hover:scale-[1.03] active:scale-[0.99] motion-reduce:transform-none ${FOCUS}`;

export interface CompanyProps {
  view: CompanyView<CollectionMask>;
  /** You have the title, see lib/story/ferry.ts. */
  chronicler: boolean;
  /** The memory your old mask can take you back to, see reflection.ts. */
  reflectionStory?: ReflectionStory | null;
  onWear: WearHandler;
  wearing: Wearing;
  /** Why the last change of masks wasn't saved. */
  error: string | null;
  /** Why the page couldn't be refreshed, so it may be behind what was saved. */
  refreshError?: string | null;
  onDismissError: () => void;
}

/** You, and the six villages with whoever has joined you from each. */
export function Company(props: CompanyProps) {
  const { view } = props;
  const [open, setOpen] = useState<CharacterId | null>(null);
  // The village whose shape in the mist was tapped last.
  const [noticed, setNoticed] = useState<string | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    return () => restoreFocus(openerRef.current, null, document);
  }, [open]);

  const close = useCallback(() => setOpen(null), []);
  const powers = usePopup();

  const met = view.company.filter((member) => !view.unmet.includes(member.character));
  const you = met.find((member) => member.character === "you")!;
  // Someone you haven't met may give one, but a button for it would give them away.
  const hasPowers = powerRows({ ...view, company: met }).given.length > 0;
  const show = (id: CharacterId) => (event: MouseEvent<HTMLElement>) => {
    openerRef.current = event.currentTarget;
    setOpen(id);
  };
  const head = (member: CompanyMember, place = "") => (
    <button
      key={member.character}
      type="button"
      aria-label={memberLabel(member, view)}
      onClick={show(member.character)}
      className={["rounded-2xl", PRESS, place].filter(Boolean).join(" ")}
    >
      <CharacterHead character={member.character} worn={member.worn} size="fill" />
    </button>
  );

  return (
    <section aria-label="Your company">
      <div className={YOU_BOX}>
        <button
          type="button"
          aria-label={["Change mask", memberLabel(you, view), props.chronicler && CHRONICLER]
            .filter(Boolean)
            .join(", ")}
          onClick={show("you")}
          className={`flex max-w-full flex-col items-center rounded-3xl ${FOCUS}`}
        >
          <Reflection worn={you.worn} lights />
          <span className="text-xl font-semibold leading-6">
            You
            {props.chronicler && (
              <span className="ml-2 text-xs text-slate-600">{CHRONICLER}</span>
            )}
          </span>
          <span className="mt-1 text-sm text-slate-600">{yourLine(you, view)}</span>
          <span className="mt-3 rounded-full bg-white px-5 py-2 text-sm font-semibold shadow-soft">
            Change mask <ChevronRight aria-hidden="true" className="inline size-4" />
          </span>
        </button>
        {hasPowers && (
          <Button
            ref={powers.triggerRef}
            variant="quiet"
            size="sm"
            className={YOUR_POWERS}
            aria-haspopup="dialog"
            onClick={powers.show}
          >
            <Sparkles aria-hidden="true" className="mr-1.5 size-4" />
            Your powers
          </Button>
        )}
      </div>

      <ul className={VILLAGES}>
        {REGIONS.map((region) => {
          // Only the Toa and Turaga have a place kept for them in the mist.
          const people = CAST.filter((c) => c.region === region && !isCompanion(c.id)).map((c) =>
            met.find((member) => member.character === c.id),
          );
          // A companion only has a place once you've met them.
          const companion = met.find(
            (m) => isCompanion(m.character) && character(m.character).region === region,
          );
          const missing = people.some((member) => !member);
          const names = [...people, companion].filter(isMember).map((member) => member.character);
          return (
            <li key={region} className={`${VILLAGE} ${names.length > 0 ? "bg-white/70" : "bg-white/40"}`}>
              <h3 className={VILLAGE_NAME}>
                <RegionSign region={region} />
                {region}
              </h3>
              <p className={VILLAGE_ELEMENT}>{elementOf(region)}</p>
              <div className={VILLAGE_HEADS}>
                {people.map((member, index) =>
                  member ? (
                    head(member)
                  ) : (
                    <button
                      key={index}
                      type="button"
                      aria-label={someoneIn(region)}
                      onClick={() => setNoticed(region)}
                      className={`rounded-2xl ${PRESS}`}
                    >
                      <ShapeInTheMist />
                    </button>
                  ),
                )}
                {/* Centered under the two, at the same size. The tip of a Huna reaches below a
                    head's square, so there's room under it before the names. */}
                {companion &&
                  head(companion, "col-span-2 mb-2 w-[calc(50%-2px)] justify-self-center")}
              </div>
              <p role="status" className={`${VILLAGE_LINE} text-slate-500`}>
                {noticed === region && missing
                  ? someoneIn(region)
                  : listNames(names) || "Someone is out there"}
              </p>
            </li>
          );
        })}
      </ul>

      {open && <CharacterView {...props} character={open} onClose={close} />}
      {powers.open && <PowersSheet view={view} onClose={powers.close} />}
    </section>
  );
}

function memberLabel({ character: id, worn }: CompanyMember, view: CompanyView): string {
  const { name } = character(id);
  if (!worn) return `${name}, in your old mask`;
  const { value, share } = powerOf(id, worn, view.masks);
  return `${name}, wearing ${maskName(worn.mask_id)}, ${(share ?? value).toLowerCase()}`;
}

function yourLine({ worn }: CompanyMember, view: CompanyView): string {
  if (!worn) return "Your old mask";
  const { value } = powerOf("you", worn, view.masks);
  return `${colorLabel(worn.color)} ${maskName(worn.mask_id)} · ${value}`;
}

function isMember(member: CompanyMember | undefined): member is CompanyMember {
  return member !== undefined;
}
