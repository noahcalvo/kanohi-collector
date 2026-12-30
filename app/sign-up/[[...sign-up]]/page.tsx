import { SignUp } from "@clerk/nextjs";
import { AuthPage } from "../../components/AuthPage";

export default function Page() {
  return (
    <AuthPage>
      <SignUp
        // Without it, "Sign in" may lead to Clerk's own site, where there's no way back.
        signInUrl="/sign-in"
        fallbackRedirectUrl="/api/upgrade-guest"
        signInFallbackRedirectUrl="/api/upgrade-guest"
      />
    </AuthPage>
  );
}
