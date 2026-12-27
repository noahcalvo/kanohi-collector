import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="w-full flex justify-center">
      <SignUp
        fallbackRedirectUrl="/api/upgrade-guest"
        signInFallbackRedirectUrl="/api/upgrade-guest"
      />
    </div>
  );
}
