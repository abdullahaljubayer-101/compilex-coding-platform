import type { SignInResult } from "@compilex/shared";
import { useNavigate } from "react-router";
import { useIdentityChange } from "@/api/me";
import { startPage, useNextPath, useWithNext } from "@/lib/use-next-path";

/** Goes on after a sign-in: to the second step, to the welcome page, or to the page that was wanted. */
export function useFinishSignIn() {
  const refresh = useIdentityChange();
  const navigate = useNavigate();
  const next = useNextPath();
  const withNext = useWithNext();

  return async ({ next: step }: SignInResult): Promise<void> => {
    if (step === "choose_password") return;
    const { user } = await refresh();
    if (step === "second_step" || !user) await navigate(withNext("/second-step"));
    else await navigate(user.needsWelcome ? withNext("/welcome") : startPage(next, user.role), { replace: true });
  };
}
