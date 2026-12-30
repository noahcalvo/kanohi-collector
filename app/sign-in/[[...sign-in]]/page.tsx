import { SignIn } from "@clerk/nextjs";
import { AuthPage } from "../../components/AuthPage";

export default function Page() {
  return (
    <AuthPage>
      <SignIn
        // Without it, "Sign up" may lead to Clerk's own site, where there's no way back.
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/api/upgrade-guest"
        signUpFallbackRedirectUrl="/api/upgrade-guest"
      />
    </AuthPage>
  );
}
