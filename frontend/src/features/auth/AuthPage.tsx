import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useMe, useSignOut } from "@/api/me";
import { Loading, Page } from "@/components/Page";
import { TextButton } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { DemoRoles } from "@/features/demo/DemoRoles";
import { EmailPreview, type EmailKind } from "@/features/demo/EmailPreview";
import { LookOnly } from "@/features/demo/LookOnly";
import { startPage, useNextPath } from "@/lib/use-next-path";

interface AuthPageProps {
  title: string;
  intro: string;
  /** The email that belongs to this page. The demo shows it instead of sending it. */
  demoEmail: EmailKind;
  footer?: ReactNode;
  children: ReactNode;
}

/** The frame of sign-in, sign-up and password reset, with the demo beside the form. */
export function AuthPage({ title, intro, demoEmail, footer, children }: AuthPageProps) {
  const next = useNextPath();
  const { me, user } = useMe();

  if (me?.state === "second_step") return <Navigate to={`/second-step?next=${encodeURIComponent(next)}`} replace />;
  if (user && !user.isDemo) return <Navigate to={startPage(next, user.role)} replace />;

  return (
    <Page title={title}>
      <div className="mx-auto grid max-w-md gap-6 lg:max-w-5xl lg:grid-cols-2 lg:items-start">
        <Panel>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-2 mb-6 text-muted-foreground">{intro}</p>
          {!me && <Loading what="the form" />}
          {me && (user ? <LookOnly note={<LeaveForReal />}>{children}</LookOnly> : children)}
          {footer && <div className="mt-6 space-y-2 text-sm text-muted-foreground">{footer}</div>}
        </Panel>
        {user && <EmailPreview kind={demoEmail} />}
        {!user && (
          <Panel aria-labelledby="demo-title">
            <h2 id="demo-title" className="text-xl font-semibold">
              Just looking? Try the demo
            </h2>
            <p className="mt-2 mb-6 text-muted-foreground">One click, no account and no email. Pick a role:</p>
            <DemoRoles next={next} />
          </Panel>
        )}
      </div>
    </Page>
  );
}

function LeaveForReal() {
  const signOut = useSignOut();
  return (
    <>
      <p>You are in the demo, so this form is only here to look at. The demo has no passwords and sends no emails.</p>
      <TextButton onClick={() => signOut.mutate(undefined)} disabled={signOut.isPending}>
        Leave the demo and use it for real
      </TextButton>
    </>
  );
}
