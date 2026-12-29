import { welcomeSchema } from "@compilex/shared";
import { Navigate, useNavigate } from "react-router";
import { api } from "@/api/client";
import { useIdentityChange, useMe } from "@/api/me";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Loading, Page } from "@/components/Page";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useForm } from "@/lib/use-form";
import { startPage, useNextPath, useWithNext } from "@/lib/use-next-path";
import { RoleField } from "./RoleField";
import { RulesLine } from "./RulesLine";

/** For people who already had a login from another app and are here for the first time. */
export default function WelcomePage() {
  const { me, user } = useMe();
  const next = useNextPath();
  const withNext = useWithNext();

  if (me && !user) return <Navigate to={withNext("/sign-in")} replace />;
  if (user && !user.needsWelcome) return <Navigate to={startPage(next, user.role)} replace />;
  return (
    <Page title="Welcome">
      <Panel className="mx-auto max-w-md">
        <h1 className="text-2xl font-bold">Welcome to CompileX</h1>
        <p className="mt-2 mb-6 text-muted-foreground">
          Your login from another app by the same developer works here too. Tell us who you are, and you are ready.
        </p>
        {user ? <WelcomeForm /> : <Loading what="your account" />}
      </Panel>
    </Page>
  );
}

function WelcomeForm() {
  const refresh = useIdentityChange();
  const navigate = useNavigate();
  const next = useNextPath();
  const { form, errors, message, isBusy } = useForm({
    schema: welcomeSchema,
    async submit(values) {
      await api.send("POST", "/me/welcome", values);
      const { user } = await refresh();
      await navigate(user ? startPage(next, user.role) : next, { replace: true });
    },
  });
  return (
    <form {...form} className="space-y-5">
      {message && <Notice kind="error">{message}</Notice>}
      <Field
        name="displayName"
        label="Name"
        autoComplete="name"
        autoFocus
        hint="Other people see it."
        error={errors["displayName"]}
      />
      <RoleField error={errors["role"]} />
      <RulesLine />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Saving..." : "Start"}
      </Button>
    </form>
  );
}
