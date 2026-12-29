import { roles, type Role, type UserList } from "@compilex/shared";
import { useId, useState } from "react";
import { messageOf } from "@/api/client";
import { useChangePerson } from "@/api/people";
import { Confirm } from "@/components/Confirm";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { roleInfo } from "@/lib/roles";

const gets: Record<Role, string> = {
  learner: "A learner solves problems, takes lessons, gets points and applies for jobs.",
  employer: "An employer can present a company and post jobs, and gets no points for answers.",
  admin: "An admin sees the email address of everyone, and can change people, content, companies and jobs. The admin area opens after two-step sign-in is on.",
};
const loses: Record<Role, string> = {
  learner: "The points and answers stay.",
  employer: "The jobs of this person go offline, and the applications for them can no longer be opened.",
  admin: "The admin area closes at once.",
};

/** Changes the role of one person, or suspends the person. Both work at once. */
export function ManagePerson({ id, displayName, role, status }: UserList["users"][number]) {
  const [chosen, setChosen] = useState(role);
  const [message, setMessage] = useState("");
  const { mutateAsync: change, isPending, error } = useChangePerson(id);
  const roleId = useId();
  const isSuspended = status === "suspended";

  async function saveRole() {
    setMessage("");
    if (chosen !== role) await change({ role: chosen });
    setMessage(`The role of ${displayName} is now: ${roleInfo[chosen].label}.`);
  }

  async function setSuspended(suspend: boolean) {
    setMessage("");
    await change({ status: suspend ? "suspended" : "active" });
    setMessage(suspend ? `${displayName} is suspended.` : `${displayName} can sign in again.`);
  }

  return (
    <div className="space-y-6">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void saveRole().catch(() => undefined);
        }}
      >
        <label htmlFor={roleId} className="block text-sm font-medium">
          Role of {displayName}
        </label>
        <div className="flex flex-wrap gap-3">
          <select
            id={roleId}
            value={chosen}
            aria-describedby={`${roleId}-about`}
            onChange={(event) => {
              setChosen(event.target.value as Role);
              setMessage("");
            }}
            className="h-11 rounded-md border border-compilex-gray-light bg-compilex-dark px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm"
          >
            {roles.map((value) => (
              <option key={value} value={value}>
                {roleInfo[value].label}
              </option>
            ))}
          </select>
          <Button type="submit" className="h-11" disabled={isPending}>
            Save role
          </Button>
        </div>
        <p id={`${roleId}-about`} className="max-w-prose text-sm text-muted-foreground">
          {gets[chosen]} {chosen !== role && loses[role]}
        </p>
        {error && <Notice kind="error">{messageOf(error)}</Notice>}
      </form>
      <Confirm
        label={isSuspended ? "Take back the suspension" : "Suspend"}
        about={displayName}
        question={
          isSuspended
            ? `${displayName} can sign in again, and the profile, jobs and applications are shown again.`
            : `${displayName} is signed out on every device and cannot sign in. The profile, jobs and applications are hidden until an admin takes this back. Nothing is deleted.`
        }
        yes={isSuspended ? "Yes, take it back" : "Yes, suspend"}
        no="Cancel"
        act={() => setSuspended(!isSuspended)}
      />
      <p role="status" aria-label="What has changed" className="text-sm text-green-300 empty:hidden">
        {message}
      </p>
    </div>
  );
}
