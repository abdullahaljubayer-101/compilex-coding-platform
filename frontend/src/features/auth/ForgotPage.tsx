import { codeSentSchema, newPasswordRule, requestCodeSchema, resetPasswordSchema, signInResultSchema } from "@compilex/shared";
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

export default function ForgotPage() {
  const [sent, setSent] = useState<{ email: string; challengeId: string } | null>(null);
  const withNext = useWithNext();

  return (
    <AuthPage
      title="Choose a new password"
      intro="We send a code to your email address. With it you can set a new password."
      demoEmail="reset"
      footer={
        <p>
          You remember it? <TextLink to={withNext("/sign-in")}>Sign in</TextLink>
        </p>
      }
    >
      {sent ? (
        <NewPasswordForm {...sent} onStartAgain={() => setSent(null)} />
      ) : (
        <AskForCode onSent={(email, challengeId) => setSent({ email, challengeId })} />
      )}
    </AuthPage>
  );
}

function AskForCode({ onSent }: { onSent: (email: string, challengeId: string) => void }) {
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: requestCodeSchema,
    submit: async (values) =>
      onSent(values.email, (await api.post("/auth/forgot", values, codeSentSchema)).challengeId),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {message && <Notice kind="error">{message}</Notice>}
      <Field name="email" type="email" label="Email" autoComplete="username" error={errors["email"]} />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Sending..." : "Send the code"}
      </Button>
    </form>
  );
}

interface NewPasswordFormProps {
  email: string;
  challengeId: string;
  onStartAgain: () => void;
}

function NewPasswordForm({ email, challengeId, onStartAgain }: NewPasswordFormProps) {
  const finish = useFinishSignIn();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: resetPasswordSchema,
    read: (data) => ({ challengeId, code: data.get("code"), password: data.get("password") }),
    submit: async (values) => finish(await api.post("/auth/reset", values, signInResultSchema)),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <CodeSentNotice email={email} isOnlyForAccounts onStartAgain={onStartAgain} />
      {message && <Notice kind="error">{message}</Notice>}
      <CodeField error={errors["code"]} />
      <PasswordField
        name="password"
        label="New password"
        autoComplete="new-password"
        hint={`${newPasswordRule} You will be signed out everywhere else. If you use the same login in another app of our team, its password changes too.`}
        error={errors["password"]}
      />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Saving..." : "Save and sign in"}
      </Button>
    </form>
  );
}
