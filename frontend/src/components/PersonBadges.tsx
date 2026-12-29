import type { Role } from "@compilex/shared";
import type { ReactNode } from "react";
import { roleInfo } from "@/lib/roles";
import { cn, initialsOf } from "@/lib/utils";

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

export function RoleBadge({ role }: { role: Role }) {
  const { label, Icon } = roleInfo[role];
  return (
    <span className={cn(pill, "border-compilex-gray-light text-gray-200")}>
      <Icon className="size-3.5 text-compilex-red-light" aria-hidden />
      {label}
    </span>
  );
}

/** Marks people, companies and jobs that are made up. */
export const SampleBadge = () => (
  <span className={cn(pill, "border-amber-400/40 bg-amber-400/10 text-amber-200")}>Sample</span>
);

/** Says below or above a list what "Sample" means there. */
export const SampleNote = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("flex items-start gap-2 text-sm text-muted-foreground", className)}>
    <SampleBadge />
    <span>{children}</span>
  </p>
);

export const SuspendedBadge = () => (
  <span className={cn(pill, "border-red-400/40 bg-red-400/10 text-red-200")}>Suspended</span>
);

export const Initials = ({ name, className }: { name: string; className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "grid size-10 shrink-0 place-items-center rounded-full border border-compilex-gray-light bg-compilex-gray-dark text-sm font-semibold text-white",
      className,
    )}
  >
    {initialsOf(name)}
  </span>
);
