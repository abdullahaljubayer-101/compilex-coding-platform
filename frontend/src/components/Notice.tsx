import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const kinds = {
  error: { Icon: CircleAlert, className: "border-compilex-red/50 bg-compilex-red/10", icon: "text-compilex-red-light" },
  success: { Icon: CircleCheck, className: "border-emerald-500/40 bg-emerald-500/10", icon: "text-emerald-400" },
  info: { Icon: Info, className: "border-compilex-gray-light bg-compilex-gray-dark/60", icon: "text-gray-300" },
};

/** A short message inside a page. Errors and good news are also read out by screen readers. */
export function Notice({ kind = "info", children }: { kind?: keyof typeof kinds; children: ReactNode }) {
  const { Icon, className, icon } = kinds[kind];
  return (
    <div
      role={kind === "error" ? "alert" : kind === "success" ? "status" : undefined}
      className={cn("flex gap-3 rounded-lg border p-4 text-sm leading-6", className)}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", icon)} aria-hidden />
      <div className="min-w-0 space-y-2">{children}</div>
    </div>
  );
}
