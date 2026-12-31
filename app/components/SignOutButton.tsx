"use client";
import { SignOutButton as ClerkSignOutButton } from "@clerk/nextjs";
import { forgetHeld } from "../lib/heldData";
import { Button } from "./Button";

export function SignOutButton() {
  return (
    <ClerkSignOutButton>
      <Button variant="secondary" onClick={forgetHeld}>Sign out</Button>
    </ClerkSignOutButton>
  );
}
