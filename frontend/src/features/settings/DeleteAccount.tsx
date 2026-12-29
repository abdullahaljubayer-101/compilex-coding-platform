import { deleteAccountSchema } from "@compilex/shared";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api } from "@/api/client";
import { useIdentityChange } from "@/api/me";
import type { SignedInUser } from "@/app/SignedInPage";
import { CodeField, PasswordField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { forgetClosedList } from "@/features/start/closed-list";
import { clearDrafts } from "@/lib/drafts";
import { useForm } from "@/lib/use-form";

export function DeleteAccount({ user }: { user: SignedInUser }) {
  const [isOpen, setIsOpen] = useState(false);

  if (user.isDemo) return <Notice>Use "Leave the demo". Your demo data is removed tonight.</Notice>;
  return (
    <div className="space-y-5">
      <div className="space-y-2 text-sm">
        <p>Your profile, your settings, your CVs and applications, your company with its jobs, and everything else you did here are deleted at once. Nobody can bring them back.</p>
        <p className="text-muted-foreground">
          Your login itself stays, because it may also open other apps by the same developer. If you sign in here again, you start
          with an empty account.
        </p>
      </div>
      {isOpen ? (
        <DeleteForm user={user} onCancel={() => setIsOpen(false)} />
      ) : (
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          Delete my account
        </Button>
      )}
    </div>
  );
}

function DeleteForm({ user, onCancel }: { user: SignedInUser; onCancel: () => void }) {
  const refresh = useIdentityChange();
  const navigate = useNavigate();
  const { form, errors, message, isBusy } = useForm({
    schema: deleteAccountSchema,
    submit: async (values) => {
      await api.send("POST", "/me/delete", values);
      clearDrafts();
      forgetClosedList(user);
      // Away from this page first, because it needs an account.
      await navigate("/");
      await refresh();
      toast({ title: "Your account is deleted", description: "Thank you for trying CompileX." });
    },
  });
  return (
    <form {...form} className="space-y-5 border-t border-compilex-gray-dark pt-5">
      <PasswordField
        name="password"
        label="Your password, to be sure that it is you"
        autoComplete="current-password"
        autoFocus
        error={errors["password"]}
      />
      {user.hasTwoStep && (
        <CodeField label="Code from the app" inputMode="text" maxLength={14} autoFocus={false} error={errors["code"]} />
      )}
      {message && <Notice kind="error">{message}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isBusy}>
          {isBusy ? "Deleting..." : "Delete everything now"}
        </Button>
        <Button variant="outline" onClick={onCancel} type="button">
          Keep my account
        </Button>
      </div>
    </form>
  );
}
