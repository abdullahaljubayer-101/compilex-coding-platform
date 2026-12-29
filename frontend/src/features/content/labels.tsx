import type { ContentEntry } from "@compilex/shared";
import { cn } from "@/lib/utils";

const Pill = ({ className, children }: { className: string; children: string }) => (
  <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", className)}>{children}</span>
);

/** What an admin has done with it. */
export const ContentBadges = ({ isEdited, isHidden, isOutdated }: Pick<ContentEntry, "isEdited" | "isHidden" | "isOutdated">) => (
  <>
    {isEdited && <Pill className="border-sky-400/40 bg-sky-400/10 text-sky-200">Changed</Pill>}
    {isHidden && <Pill className="border-red-400/40 bg-red-400/10 text-red-200">Hidden</Pill>}
    {isOutdated && <Pill className="border-amber-400/40 bg-amber-400/10 text-amber-200">Look again</Pill>}
  </>
);
