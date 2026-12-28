import { profileSchema } from "@compilex/shared";
import { api } from "@/api/client";
import { useRefreshMe } from "@/api/me";
import type { SignedInUser } from "@/app/SignedInPage";
import { Field, TextField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { useForm } from "@/lib/use-form";

const links = [
  { name: "website", label: "Website", placeholder: "https://example.com" },
  { name: "github", label: "GitHub", placeholder: "https://github.com/your-name" },
  { name: "linkedin", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/your-name" },
] as const;

export function ProfileForm({ user }: { user: SignedInUser }) {
  const refresh = useRefreshMe();
  const { onSubmit, errors, message, isBusy, isDone } = useForm({
    schema: profileSchema,
    read: (data) => ({
      displayName: data.get("displayName"),
      username: data.get("username"),
      bio: data.get("bio"),
      isPublic: data.has("isPublic"),
      links: Object.fromEntries(links.map(({ name }) => [name, data.get(`links.${name}`) || null])),
    }),
    submit: async (values) => {
      await api.send("PATCH", "/me/profile", values);
      await refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="displayName" label="Name" autoComplete="name" defaultValue={user.displayName} error={errors["displayName"]} />
        <Field
          name="username"
          label="Username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={user.username}
          hint="The address of your profile page."
          error={errors["username"]}
        />
      </div>
      <TextField name="bio" label="About you" rows={3} defaultValue={user.bio} hint="At most 300 characters." error={errors["bio"]} />
      {links.map(({ name, label, placeholder }) => (
        <Field
          key={name}
          name={`links.${name}`}
          type="url"
          label={label}
          placeholder={placeholder}
          defaultValue={user.links[name] ?? ""}
          error={errors[`links.${name}`]}
        />
      ))}
      <label className="flex gap-3">
        <input type="checkbox" name="isPublic" defaultChecked={user.isPublic} className="mt-0.5 size-5 shrink-0 accent-compilex-red-dark" />
        <span className="text-sm">
          <span className="block font-medium">Public profile</span>
          <span className="block text-muted-foreground">People can open your profile page and see you on the leaderboard. Without it, only you can.</span>
        </span>
      </label>
      {message && <Notice kind="error">{message}</Notice>}
      {isDone && <Notice kind="success">Your profile is saved.</Notice>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" disabled={isBusy}>
          {isBusy ? "Saving..." : "Save the profile"}
        </Button>
        <TextLink to={`/people/${user.username}`} className="text-sm">
          See your profile page
        </TextLink>
      </div>
    </form>
  );
}
