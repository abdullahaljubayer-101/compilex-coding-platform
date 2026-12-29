import type { Role } from "@compilex/shared";
import { messageOf } from "@/api/client";
import { useSwitchRole } from "@/api/me";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextLink";
import { roleInfo } from "@/lib/roles";

const steps: { role: Role; label: string; goTo: string }[] = [
  { role: "employer", label: "Post a job", goTo: "/employer/jobs/new" },
  { role: "admin", label: "Approve it", goTo: "/admin/approvals?kind=jobs" },
  { role: "learner", label: "Find it and apply", goTo: "/jobs" },
  { role: "employer", label: "Read the CV and answer", goTo: "/employer" },
  { role: "learner", label: "See the answer", goTo: "/applications" },
];

/** The roles of a demo visit work together. Each step switches to the right one. */
export function DemoStory() {
  const switchRole = useSwitchRole();
  return (
    <div className="space-y-3 border-t border-compilex-gray-dark px-5 py-4">
      <h3 className="font-medium">Or play one story through all three roles</h3>
      <ol className="flex flex-col gap-x-6 gap-y-3 text-sm sm:flex-row sm:flex-wrap">
        {steps.map(({ role, label, goTo }, index) => (
          <li key={label} className="flex items-baseline gap-2">
            <span className="font-mono text-compilex-red-light" aria-hidden>
              {index + 1}
            </span>
            <span className="text-muted-foreground">{roleInfo[role].label}:</span>
            <TextButton aria-disabled={switchRole.isPending} onClick={() => !switchRole.isPending && switchRole.mutate({ role, goTo })}>
              {label}
            </TextButton>
          </li>
        ))}
      </ol>
      {switchRole.error && <Notice kind="error">{messageOf(switchRole.error)}</Notice>}
    </div>
  );
}
