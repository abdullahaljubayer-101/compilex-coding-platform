import {
  codeSentSchema,
  confirmCodeSchema,
  passwordSignInSchema,
  requestCodeSchema,
  signInResultSchema,
} from "@compilex/shared";
import { useState } from "react";
import { api } from "@/api/client";
import { CodeField, Field, PasswordField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { useForm } from "@/lib/use-form";
import { useWithNext } from "@/lib/use-next-path";
import { AuthPage } from "./AuthPage";
import { CodeSentNotice } from "./CodeSentNotice";
import { useFinishSignIn } from "./use-finish-sign-in";

export default function SignInPage() {
  const [way, setWay] = useState<"password" | "code">("password");
  const withNext = useWithNext();

  return (
    <AuthPage
      title="Sign in"
      intro={way === "password" ? "Good to see you again." : "We send you a code, so you need no password."}
      demoEmail="signIn"
      footer={
        <p>
          New here? <TextLink to={withNext("/sign-up")}>Create an account</TextLink>
        </p>
      }
    >
      {way === "password" ? <PasswordForm /> : <CodeForm />}
      <div className="mt-6 flex items-center gap-4 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-compilex-gray-dark after:h-px after:flex-1 after:bg-compilex-gray-dark">
        or
      </div>
      <Button variant="outline" className="mt-6 h-11 w-full" onClick={() => setWay(way === "password" ? "code" : "password")}>
        {way === "password" ? "Email me a code instead" : "Use my password instead"}
      </Button>
    </AuthPage>
  );
}

function PasswordForm() {
  const finish = useFinishSignIn();
  const withNext = useWithNext();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: passwordSignInSchema,
    submit: async (values) => finish(await api.post("/auth/sign-in", values, signInResultSchema)),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {message && <Notice kind="error">{message}</Notice>}
      <Field name="email" type="email" label="Email" autoComplete="username" error={errors["email"]} />
      <PasswordField name="password" label="Password" autoComplete="current-password" error={errors["password"]} />
      <p className="text-sm">
        <TextLink to={withNext("/forgot")}>Forgot your password?</TextLink>
      </p>
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}

function CodeForm() {
  const [sent, setSent] = useState<{ email: string; challengeId: string } | null>(null);
  return sent ? (
    <EnterCode {...sent} onStartAgain={() => setSent(null)} />
  ) : (
    <AskForCode onSent={(email, challengeId) => setSent({ email, challengeId })} />
  );
}

function AskForCode({ onSent }: { onSent: (email: string, challengeId: string) => void }) {
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: requestCodeSchema,
    submit: async (values) => onSent(values.email, (await api.post("/auth/code", values, codeSentSchema)).challengeId),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {message && <Notice kind="error">{message}</Notice>}
      <Field name="email" type="email" label="Email" autoComplete="username" autoFocus error={errors["email"]} />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Sending..." : "Send the code"}
      </Button>
    </form>
  );
}

function EnterCode({ email, challengeId, onStartAgain }: { email: string; challengeId: string; onStartAgain: () => void }) {
  const finish = useFinishSignIn();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: confirmCodeSchema,
    read: (data) => ({ challengeId, code: data.get("code") }),
    submit: async (values) => finish(await api.post("/auth/code/confirm", values, signInResultSchema)),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <CodeSentNotice email={email} isOnlyForAccounts onStartAgain={onStartAgain} />
      {message && <Notice kind="error">{message}</Notice>}
      <CodeField error={errors["code"]} />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Checking..." : "Sign in"}
      </Button>
    </form>
  );
}
