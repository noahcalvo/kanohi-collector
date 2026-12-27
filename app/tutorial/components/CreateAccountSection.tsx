"use client";

import Link from "next/link";
import { Button, buttonClasses } from "@/app/components/Button";
import { TutorialPanel } from "@/app/tutorial/components/TutorialPanel";

export function CreateAccountSection(props: {
  isGuest: boolean;
  advancing: boolean;
  onAdvance: () => void;
}) {
  if (!props.isGuest) {
    return (
      <TutorialPanel title="All set.">
        <p>You’re signed in, so we’ll skip account setup.</p>
        <Button size="lg" className="w-full" onClick={props.onAdvance} disabled={props.advancing}>
          {props.advancing ? "Continuing…" : "Continue"}
        </Button>
      </TutorialPanel>
    );
  }

  return (
    <TutorialPanel eyebrow="Keep your collection" title="Create an account?">
      <p>Creating an account ties your progress to you, not this device.</p>
      <div className="flex flex-col gap-3">
        <Link
          className={buttonClasses({ size: "lg", className: "w-full" })}
          href="/sign-up?redirect_url=/api/upgrade-guest"
        >
          Create account
        </Link>
        <Button
          variant="quiet"
          size="lg"
          className="w-full"
          onClick={props.onAdvance}
          disabled={props.advancing}
        >
          {props.advancing ? "Continuing…" : "Not now"}
        </Button>
      </div>
    </TutorialPanel>
  );
}
