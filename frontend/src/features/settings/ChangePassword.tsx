import { changePasswordSchema, newPasswordRule } from "@compilex/shared";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { SignedInUser } from "@/app/SignedInPage";
import { PasswordField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { LookOnly } from "@/features/demo/LookOnly";
import { useForm } from "@/lib/use-form";
import { demoPasswordNote } from "./demo-note";

export function ChangePassword({ user }: { user: SignedInUser }) {
  const form = <PasswordForm email={user.email} />;
  return user.isDemo ? <LookOnly note={demoPasswordNote}>{form}</LookOnly> : form;
}

function PasswordForm({ email }: { email: string }) {
  const queryClient = useQueryClient();
  const { onSubmit, errors, message, isBusy, isDone } = useForm({
    schema: changePasswordSchema,
    clearAfter: true,
    submit: async (values) => {
      await api.send("POST", "/me/password", values);
      await queryClient.invalidateQueries({ queryKey: ["devices"] });
    },
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {/* Password managers need to know which login changes. */}
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <PasswordField name="currentPassword" label="Current password" autoComplete="current-password" error={errors["currentPassword"]} />
      <PasswordField
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        hint={`${newPasswordRule} If you use the same login in another app of our team, its password changes too.`}
        error={errors["newPassword"]}
      />
      {message && <Notice kind="error">{message}</Notice>}
      {isDone && <Notice kind="success">Your new password is saved. All other devices are signed out.</Notice>}
      <Button type="submit" disabled={isBusy}>
        {isBusy ? "Saving..." : "Change the password"}
      </Button>
    </form>
  );
}
