import { secondStepSchema, signInResultSchema } from "@compilex/shared";
import { Navigate } from "react-router";
import { api } from "@/api/client";
import { useMe, useSignOut } from "@/api/me";
import { CodeField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Loading, Page } from "@/components/Page";
import { TextButton } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useForm } from "@/lib/use-form";
import { useNextPath, useWithNext } from "@/lib/use-next-path";
import { useFinishSignIn } from "./use-finish-sign-in";

export default function SecondStepPage() {
  const { me } = useMe();
  const next = useNextPath();
  const withNext = useWithNext();

  if (me?.state === "signed_out") return <Navigate to={withNext("/sign-in")} replace />;
  if (me?.state === "signed_in") return <Navigate to={next} replace />;
  return (
    <Page title="Second step">
      <Panel className="mx-auto max-w-md">
        <h1 className="text-2xl font-bold">Second step</h1>
        <p className="mt-2 mb-6 text-muted-foreground">Open your authenticator app and enter the code for CompileX.</p>
        {me ? <SecondStepForm /> : <Loading what="the form" />}
      </Panel>
    </Page>
  );
}

function SecondStepForm() {
  const finish = useFinishSignIn();
  const signOut = useSignOut();
  const withNext = useWithNext();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: secondStepSchema,
    submit: async (values) => finish(await api.post("/auth/second-step", values, signInResultSchema)),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {message && <Notice kind="error">{message}</Notice>}
      <CodeField
        label="Code"
        inputMode="text"
        maxLength={14}
        autoCapitalize="characters"
        hint="No phone at hand? Enter one of your recovery codes."
        error={errors["code"]}
      />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Checking..." : "Go on"}
      </Button>
      <p className="text-sm">
        <TextButton onClick={() => signOut.mutate(withNext("/sign-in"))}>Cancel and sign in with another account</TextButton>
      </p>
    </form>
  );
}
