import {
  codeSentSchema,
  confirmCodeSchema,
  newPasswordSchema,
  signInResultSchema,
  signUpSchema,
} from "@compilex/shared";
import { useState } from "react";
import { z } from "zod";
import { api } from "@/api/client";
import { CodeField, Field, PasswordField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { useForm } from "@/lib/use-form";
import { useWithNext } from "@/lib/use-next-path";
import { AuthPage } from "./AuthPage";
import { CodeSentNotice } from "./CodeSentNotice";
import { RoleField } from "./RoleField";
import { useFinishSignIn } from "./use-finish-sign-in";

type Step =
  | { name: "details" }
  | { name: "code"; email: string; challengeId: string }
  | { name: "password"; email: string; challengeId: string; code: string };

/** Three steps: who you are, the code from the email, and a password. A known address skips the last one. */
export default function SignUpPage() {
  const [step, setStep] = useState<Step>({ name: "details" });
  const withNext = useWithNext();
  const startAgain = () => setStep({ name: "details" });

  return (
    <AuthPage
      title="Create an account"
      intro={step.name === "password" ? "Your email is confirmed. One last step." : "Free, and ready in a minute."}
      demoEmail="signUp"
      footer={
        <p>
          You have an account? <TextLink to={withNext("/sign-in")}>Sign in</TextLink>
        </p>
      }
    >
      {step.name === "details" && (
        <DetailsForm onSent={(email, challengeId) => setStep({ name: "code", email, challengeId })} />
      )}
      {step.name === "code" && (
        <CodeForm {...step} onStartAgain={startAgain} onNewAddress={(code) => setStep({ ...step, name: "password", code })} />
      )}
      {step.name === "password" && <PasswordForm {...step} onStartAgain={startAgain} />}
    </AuthPage>
  );
}

function DetailsForm({ onSent }: { onSent: (email: string, challengeId: string) => void }) {
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: signUpSchema,
    submit: async (values) =>
      onSent(values.email, (await api.post("/auth/sign-up", values, codeSentSchema)).challengeId),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {message && <Notice kind="error">{message}</Notice>}
      <Field name="displayName" label="Name" autoComplete="name" hint="Other people see it." error={errors["displayName"]} />
      <Field
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        hint="We send a code to it. Other people never see it."
        error={errors["email"]}
      />
      <RoleField error={errors["role"]} />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Sending..." : "Send me the code"}
      </Button>
    </form>
  );
}

interface CodeFormProps {
  email: string;
  challengeId: string;
  onStartAgain: () => void;
  onNewAddress: (code: string) => void;
}

function CodeForm({ email, challengeId, onStartAgain, onNewAddress }: CodeFormProps) {
  const finish = useFinishSignIn();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: confirmCodeSchema,
    read: (data) => ({ challengeId, code: data.get("code") }),
    async submit(values) {
      const result = await api.post("/auth/sign-up/confirm", values, signInResultSchema);
      if (result.next === "choose_password") onNewAddress(values.code);
      else await finish(result);
    },
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <CodeSentNotice email={email} onStartAgain={onStartAgain} />
      {message && <Notice kind="error">{message}</Notice>}
      <CodeField error={errors["code"]} />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Checking..." : "Go on"}
      </Button>
    </form>
  );
}

interface PasswordFormProps {
  email: string;
  challengeId: string;
  code: string;
  onStartAgain: () => void;
}

function PasswordForm({ email, challengeId, code, onStartAgain }: PasswordFormProps) {
  const finish = useFinishSignIn();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: z.object({ password: newPasswordSchema }),
    submit: async ({ password }) =>
      finish(await api.post("/auth/sign-up/confirm", { challengeId, code, password }, signInResultSchema)),
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {message && (
        <Notice kind="error">
          <p>{message}</p>
          <Button variant="outline" size="sm" onClick={onStartAgain}>
            Start again
          </Button>
        </Notice>
      )}
      {/* Password managers save the password together with this name. */}
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        autoFocus
        hint="At least 10 characters. A few random words are easy to remember."
        error={errors["password"]}
      />
      <Button type="submit" className="h-11 w-full" disabled={isBusy}>
        {isBusy ? "Creating your account..." : "Create my account"}
      </Button>
    </form>
  );
}
