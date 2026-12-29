import { signUpRoleSchema } from "@compilex/shared";
import { Notes } from "@/components/Field";
import { roleInfo } from "@/lib/roles";

/** Learner or employer. Nobody can sign up as an admin. */
export function RoleField({ error }: { error?: string | undefined }) {
  return (
    <fieldset aria-describedby={error ? "role-error" : undefined}>
      <legend className="mb-2 text-sm font-medium">I am here as</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {signUpRoleSchema.options.map((role) => {
          const { label, Icon, about } = roleInfo[role];
          return (
            <label
              key={role}
              className="flex cursor-pointer gap-3 rounded-lg border border-compilex-gray-dark bg-compilex-dark p-4 has-checked:border-compilex-red-light has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input type="radio" name="role" value={role} defaultChecked={role === "learner"} className="sr-only" />
              <Icon className="mt-0.5 size-5 shrink-0 text-compilex-red-light" aria-hidden />
              <span>
                <span className="block font-medium text-white">{label}</span>
                <span className="block text-sm text-muted-foreground">{about}</span>
              </span>
            </label>
          );
        })}
      </div>
      <div className="mt-2">
        <Notes id="role" error={error} />
      </div>
    </fieldset>
  );
}
