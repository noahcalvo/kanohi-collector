import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="w-full flex justify-center">
      <SignIn
        fallbackRedirectUrl="/api/upgrade-guest"
        signUpFallbackRedirectUrl="/api/upgrade-guest"
      />
    </div>
  );
}
