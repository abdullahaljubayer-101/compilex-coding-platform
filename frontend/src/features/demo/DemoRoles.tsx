import { roles, type Role } from "@compilex/shared";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router";
import { messageOf } from "@/api/client";
import { useEnterDemo } from "@/api/me";
import { Notice } from "@/components/Notice";
import { roleInfo } from "@/lib/roles";

/** One button for each role. A single click opens the demo and goes on to the page that was wanted. */
export function DemoRoles({ next }: { next: string }) {
  const enterDemo = useEnterDemo();
  const navigate = useNavigate();
  const enter = (role: Role) => enterDemo.mutate(role, { onSuccess: () => void navigate(next) });

  return (
    <div className="space-y-3">
      {roles.map((role) => {
        const { label, Icon, about } = roleInfo[role];
        return (
          <button
            key={role}
            type="button"
            onClick={() => enter(role)}
            disabled={enterDemo.isPending}
            className="group flex w-full items-center gap-4 rounded-lg border border-compilex-gray-dark bg-compilex-dark p-4 text-left transition-colors hover:border-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:opacity-60"
          >
            <Icon className="size-6 shrink-0 text-compilex-red-light" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-white">{label}</span>
              <span className="block text-sm text-muted-foreground">{about}</span>
            </span>
            <ArrowRight
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              aria-hidden
            />
          </button>
        );
      })}
      {enterDemo.error && <Notice kind="error">{messageOf(enterDemo.error)}</Notice>}
    </div>
  );
}
