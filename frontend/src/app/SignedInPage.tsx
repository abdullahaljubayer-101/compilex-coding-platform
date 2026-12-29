import type { Me } from "@compilex/shared";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page } from "@/components/Page";
import { withNext } from "@/lib/next-path";

export type SignedInUser = NonNullable<Me["user"]>;

/**
 * A page that needs an account. Others go to the sign-in, which also offers the demo, and come back afterwards.
 * It only guides people. What they may see and change is decided by the API.
 */
export function SignedInPage({ title, children }: { title: string; children: (user: SignedInUser) => ReactNode }) {
  const { me, user, error, retry } = useMe();
  const location = useLocation();

  // Whoever leaves the demo or deletes the account is on the way to another page. The address changes a moment before the page does.
  const isLeaving = window.location.pathname !== location.pathname;
  if (me?.state === "signed_out" && !isLeaving) return <Navigate to={withNext("/sign-in", location)} replace />;
  if (me?.state === "second_step") return <Navigate to={withNext("/second-step", location)} replace />;
  if (user?.needsWelcome) return <Navigate to={withNext("/welcome", location)} replace />;
  return (
    <Page title={title}>
      <div className="mx-auto max-w-5xl">
        {user && children(user)}
        {!user && !error && <Loading what="your account" />}
        {!user && error && <LoadFailed error={error} onRetry={() => void retry()} />}
      </div>
    </Page>
  );
}
