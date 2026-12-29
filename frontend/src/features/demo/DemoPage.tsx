import { Navigate } from "react-router";
import { useMe } from "@/api/me";
import { Notice } from "@/components/Notice";
import { Page } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { startPage, useNextPath, useWithNext } from "@/lib/use-next-path";
import { DemoRoles } from "./DemoRoles";

export default function DemoPage() {
  const { user } = useMe();
  const next = useNextPath();
  const withNext = useWithNext();

  if (user?.isDemo) return <Navigate to={startPage(next, user.role)} replace />;
  return (
    <Page title="Try the demo">
      <Panel className="mx-auto max-w-lg">
        <h1 className="text-2xl font-bold">Try the demo</h1>
        <p className="mt-2 mb-6 text-muted-foreground">
          One click, no account and no email. You get your own private copy, so you can change everything. It is deleted
          after a day. Which role do you want to see first? You can switch at any time.
        </p>
        {user && (
          <div className="mb-6">
            <Notice>Starting the demo signs you out of your account.</Notice>
          </div>
        )}
        <DemoRoles next={next} />
        {!user && (
          <p className="mt-6 text-sm text-muted-foreground">
            Want to stay? <TextLink to={withNext("/sign-up")}>Create an account</TextLink>
          </p>
        )}
      </Panel>
    </Page>
  );
}
