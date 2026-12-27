import {
  confirmTwoStepSchema,
  recoveryCodesSchema,
  requestTwoStepSchema,
  startTwoStepSchema,
  stopTwoStepSchema,
  twoStepStatusSchema,
  type StartTwoStep,
} from "@compilex/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/api/client";
import { useRefreshMe } from "@/api/me";
import type { SignedInUser } from "@/app/SignedInPage";
import { CodeField, PasswordField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { LookOnly } from "@/features/demo/LookOnly";
import { useForm } from "@/lib/use-form";
import { demoPasswordNote } from "./demo-note";
import { QrCode } from "./QrCode";
import { RecoveryCodes } from "./RecoveryCodes";

/** Belongs to nobody. It only shows a demo visitor what the page looks like. */
const example: StartTwoStep = {
  secret: "EXAMPLEEXAMPLEEXAMPLEEXAMPLE2345",
  uri: "otpauth://totp/CompileX:demo?secret=EXAMPLEEXAMPLEEXAMPLEEXAMPLE2345&issuer=CompileX",
};

export function TwoStep({ user }: { user: SignedInUser }) {
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  if (user.isDemo) {
    return (
      <LookOnly note={demoPasswordNote}>
        <ConnectApp {...example} onDone={() => undefined} />
      </LookOnly>
    );
  }
  if (recoveryCodes) return <RecoveryCodes codes={recoveryCodes} onSaved={() => setRecoveryCodes(null)} />;
  return user.hasTwoStep ? <TurnOff /> : <TurnOn isAdmin={user.role === "admin"} onDone={setRecoveryCodes} />;
}

function TurnOn({ isAdmin, onDone }: { isAdmin: boolean; onDone: (codes: string[]) => void }) {
  const [started, setStarted] = useState<StartTwoStep | null>(null);
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: requestTwoStepSchema,
    submit: async (values) => setStarted(await api.post("/me/two-factor/start", values, startTwoStepSchema)),
  });
  if (started) return <ConnectApp {...started} onDone={onDone} />;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {isAdmin && <Notice>Admins need two-step sign-in before they can open the admin pages.</Notice>}
      <p className="text-sm">
        It is off. You need an authenticator app, like Google Authenticator, Microsoft Authenticator or 2FAS.
      </p>
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        hint="So that nobody else can do this when you leave your browser open."
        error={errors["password"]}
      />
      {message && <Notice kind="error">{message}</Notice>}
      <Button type="submit" disabled={isBusy}>
        {isBusy ? "Checking..." : "Go on"}
      </Button>
    </form>
  );
}

function ConnectApp({ secret, uri, onDone }: StartTwoStep & { onDone: (codes: string[]) => void }) {
  const refresh = useRefreshMe();
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: confirmTwoStepSchema,
    submit: async (values) => {
      const { recoveryCodes } = await api.post("/me/two-factor/confirm", values, recoveryCodesSchema);
      onDone(recoveryCodes);
      await refresh();
    },
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="flex flex-col gap-6 sm:flex-row">
        <QrCode text={uri} label="QR code for your authenticator app" />
        <div className="min-w-0 space-y-3 text-sm">
          <p className="font-medium">1. Scan this code with your authenticator app.</p>
          <p className="text-muted-foreground">You are on your phone, or the camera does not work? Enter this key in the app:</p>
          <p className="font-mono text-base break-words text-white">{secret.match(/.{1,4}/g)?.join(" ")}</p>
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-medium">2. Enter the code that the app shows now.</p>
        <CodeField autoFocus={false} error={errors["code"]} />
      </div>
      {message && <Notice kind="error">{message}</Notice>}
      <Button type="submit" disabled={isBusy}>
        {isBusy ? "Checking..." : "Turn it on"}
      </Button>
    </form>
  );
}

function TurnOff() {
  const refresh = useRefreshMe();
  const { data: status } = useQuery({
    queryKey: ["two-step"],
    queryFn: () => api.get("/me/two-factor", twoStepStatusSchema),
    staleTime: 0,
  });
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: stopTwoStepSchema,
    submit: async (values) => {
      await api.send("POST", "/me/two-factor/disable", values);
      await refresh();
    },
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <Notice kind="success">
        <p>Two-step sign-in is on.</p>
        {status && (
          <p>
            {status.recoveryCodesLeft === 1 ? "1 recovery code is left." : `${status.recoveryCodesLeft} recovery codes are left.`}{" "}
            For new ones, turn it off and on again.
          </p>
        )}
      </Notice>
      <p className="text-sm">To turn it off, enter your password and a code from your app.</p>
      <PasswordField name="password" label="Password" autoComplete="current-password" error={errors["password"]} />
      <CodeField
        label="Code from the app"
        inputMode="text"
        maxLength={14}
        autoFocus={false}
        hint="Or one of your recovery codes."
        error={errors["code"]}
      />
      {message && <Notice kind="error">{message}</Notice>}
      <Button type="submit" variant="outline" disabled={isBusy}>
        {isBusy ? "Turning it off..." : "Turn it off"}
      </Button>
    </form>
  );
}
