"use client";

import { Button } from "@/app/components/Button";
import { TutorialPanel } from "@/app/tutorial/components/TutorialPanel";

export function OpenStarterPackSection(props: {
  reviewMode: boolean;
  starterPackOpenedAt: string | null | undefined;
  advancing?: boolean;
  opening?: boolean;
  onAdvance: () => void;
  onOpenPack: () => void;
}) {
  const { reviewMode, starterPackOpenedAt } = props;
  const busy = Boolean(props.advancing) || Boolean(props.opening);

  return (
    <TutorialPanel eyebrow="Starter pack" title="Open your first pack">
      <p>
        {reviewMode
          ? "Tutorial pack already collected."
          : starterPackOpenedAt
            ? "Already opened."
            : "Your first pack holds two common masks."}
      </p>
      {reviewMode || starterPackOpenedAt ? (
        <Button size="lg" className="w-full" onClick={props.onAdvance} disabled={busy}>
          {props.advancing ? "Continuing…" : "Continue"}
        </Button>
      ) : (
        <Button size="lg" className="w-full" onClick={props.onOpenPack} disabled={busy}>
          {props.opening ? "Opening…" : "Open pack"}
        </Button>
      )}
    </TutorialPanel>
  );
}
