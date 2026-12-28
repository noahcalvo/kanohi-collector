"use client";
import { SignOutButton as ClerkSignOutButton } from "@clerk/nextjs";
import { Button } from "./Button";

export function SignOutButton() {
  return (
    <ClerkSignOutButton>
      <Button variant="secondary">Sign out</Button>
    </ClerkSignOutButton>
  );
}
