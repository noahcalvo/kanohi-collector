"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { HOME_VILLAGES, character, isCompanion } from "../../lib/company/cast";
import type { CompanyView } from "../../lib/company/choices";
import { elementOf, listNames, maskName, someoneIn } from "../../lib/labels";
import { powerRows } from "../../lib/powers";
import { CHRONICLER } from "../../lib/story/chronicleText";
import type { CharacterId, CollectionMask, CompanyMember } from "../../lib/types";
import { usePopup } from "../hooks/usePopup";
import type { WearHandler, Wearing } from "../hooks/useWear";
import {
  VILLAGE,
  VILLAGES,
  VILLAGE_ELEMENT,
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
import { VillageRow } from "./VillageRow";

const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60";
const PRESS = `press duration-300 hover:scale-[1.03] motion-reduce:transform-none ${FOCUS}`;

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
  /** Whether a sheet is open over the page. */
  onCover?: (covered: boolean) => void;
}

/** You, and the six villages with whoever has joined you from each. */
export function Company({ children, ...props }: CompanyProps & { children?: ReactNode }) {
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
  const covered = open !== null || powers.open;
  const { onCover } = props;
  useEffect(() => onCover?.(covered), [covered, onCover]);

  const met = view.company.filter((member) => !view.unmet.includes(member.character));
  const you = met.find((member) => member.character === "you")!;
  // Someone you haven't met may give one, but a button for it would give them away.
  const hasPowers = powerRows({ ...view, company: met }).given.length > 0;
  const show = (id: CharacterId) => (event: MouseEvent<HTMLElement>) => {
    openerRef.current = event.currentTarget;
    setOpen(id);
  };
  const head = (member: CompanyMember) => (
    <button
      key={member.character}
      type="button"
      aria-label={memberLabel(member, view)}
      onClick={show(member.character)}
      className={`rounded-2xl ${PRESS}`}
    >
      <CharacterHead character={member.character} worn={member.worn} size="fill" />
    </button>
  );

  return (
    <section aria-label="Your company">
      <div className={YOU_BOX}>
        {children}
        <button
          type="button"
          aria-label={["Change mask", memberLabel(you, view), props.chronicler && CHRONICLER]
            .filter(Boolean)
            .join(", ")}
          aria-haspopup="dialog"
          title="Change mask"
          onClick={show("you")}
          className={`flex max-w-full flex-col items-center rounded-3xl ${FOCUS}`}
        >
          <Reflection worn={you.worn} lights />
          {props.chronicler && (
            <span className="text-xs font-semibold text-slate-500">{CHRONICLER}</span>
          )}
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
        {HOME_VILLAGES.map(({ region, residents }) => {
          // Only the Toa and Turaga have a place kept for them in the mist.
          const people = residents.filter((c) => !isCompanion(c.id)).map((c) =>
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
              <VillageRow
                people={people.map((member, index) =>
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
                companion={companion && head(companion)}
              />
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
  const { value, share } = powerOf(id, worn, view.masks, view.hasFavorites);
  return `${name}, wearing ${maskName(worn.mask_id)}, ${(share ?? value).toLowerCase()}`;
}

function isMember(member: CompanyMember | undefined): member is CompanyMember {
  return member !== undefined;
}
