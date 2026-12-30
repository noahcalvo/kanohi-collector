"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { usePopup } from "../hooks/usePopup";
import { useSoundAchievement } from "../hooks/useSoundAchievement";
import { useSoundSettings } from "../hooks/useSoundSettings";
import { Button } from "./Button";
import { Sheet } from "./Sheet";

const FOCUS_RING =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60";

const ROUND = `flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200/70 bg-white/70 shadow-soft transition ease-out hover:bg-white/80 active:scale-[0.99] ${FOCUS_RING}`;

/** Turns everything off or on at one press, for where a list of settings would distract. */
export function MuteButton() {
  const { supported, music, effects } = useSoundSettings();
  if (!supported) return null;
  const on = music.on || effects.on;
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      aria-label={on ? "Mute" : "Turn sound on"}
      title={on ? "Mute" : "Turn sound on"}
      onClick={() => {
        music.setOn(!on);
        effects.setOn(!on);
      }}
      className={`${ROUND} ${on ? "text-slate-900" : "text-slate-500"}`}
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}

/** The round speaker button. It opens the switches, and is crossed out when nothing can play. */
export function SoundButton() {
  const { supported, music, effects } = useSoundSettings();
  const { open, show, close, triggerRef } = usePopup();
  if (!supported) return null;
  const on = music.on || effects.on;
  const Icon = on ? Volume2 : VolumeX;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={on ? "Sound" : "Sound, off"}
        aria-haspopup="dialog"
        title="Sound"
        onClick={show}
        className={`${ROUND} ${on ? "text-slate-900" : "text-slate-500"}`}
      >
        <Icon aria-hidden="true" className="h-5 w-5" />
      </button>
      {open && (
        <Sheet label="Sound" onClose={close}>
          <h2 className="text-lg font-semibold tracking-tight">Sound</h2>
          <div className="mt-3">
            <SoundSwitches />
          </div>
          <div className="mt-4 flex justify-center">
            <Button variant="quiet" size="sm" onClick={close}>
              Close
            </Button>
          </div>
        </Sheet>
      )}
    </>
  );
}

/** Home plays the scene and opens the pack, even when the last switch was here. */
export function SettingsSound({ awarded }: { awarded: boolean }) {
  const router = useRouter();
  useSoundAchievement(awarded, () => router.push("/"));
  return <SoundSwitches />;
}

/** Both settings, as labelled switches. */
function SoundSwitches() {
  const { supported, music, effects } = useSoundSettings();
  if (!supported) return null;

  return (
    <div className="space-y-3">
      <Switch name="Music" about="Quiet sounds of a mysterious island" {...music} />
      <Switch name="Sound effects" about="Clicks, tears and chimes as you play" {...effects} />
    </div>
  );
}

function Switch({
  name,
  about,
  on,
  setOn,
}: {
  name: string;
  about: string;
  on: boolean;
  setOn: (next: boolean) => void;
}) {
  const id = useId();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-about`}
      onClick={() => setOn(!on)}
      className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-lg text-left ${FOCUS_RING}`}
    >
      <span>
        <span id={`${id}-name`} className="block font-semibold">{name}</span>
        <span id={`${id}-about`} className="block text-sm text-slate-600">{about}</span>
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 ease-out ${on ? "bg-slate-900/90" : "bg-slate-300"}`}
      >
        <span
          className={`h-6 w-6 rounded-full bg-white shadow-soft transition-transform duration-300 ease-out motion-reduce:transition-none ${on ? "translate-x-5" : ""}`}
        />
      </span>
    </button>
  );
}
