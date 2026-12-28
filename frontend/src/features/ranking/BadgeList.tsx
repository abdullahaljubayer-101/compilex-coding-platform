import { badges, badgeInfo, badgesForLater, type Badge, type LearnerProfile } from "@compilex/shared";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { badgeIcons } from "./badge-icons";

/** Earned badges with their date. `withMissing` also shows the others and how to get them. */
export function BadgeList({ earned, withMissing = false }: { earned: LearnerProfile["badges"]; withMissing?: boolean }) {
  const missing = withMissing ? badges.filter((badge) => !earned.some((entry) => entry.badge === badge)) : [];
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {earned.map(({ badge, earnedOn }) => (
        <BadgeCard key={badge} badge={badge} isEarned>
          <time dateTime={earnedOn}>{formatDate(earnedOn)}</time>
        </BadgeCard>
      ))}
      {missing.map((badge) => (
        <BadgeCard key={badge} badge={badge}>
          {badgesForLater.includes(badge) ? "Nobody can earn it yet. It comes with the courses." : badgeInfo[badge].rule}
        </BadgeCard>
      ))}
    </ul>
  );
}

function BadgeCard({ badge, isEarned = false, children }: { badge: Badge; isEarned?: boolean; children: ReactNode }) {
  const Icon = badgeIcons[badge];
  return (
    <li className={cn("flex items-center gap-3 rounded-lg border p-3", isEarned ? "border-amber-300/40 bg-amber-300/5" : "border-dashed border-compilex-gray-light")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", isEarned ? "bg-amber-300/15 text-amber-200" : "bg-compilex-gray-dark text-gray-400")}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-medium">
          {badgeInfo[badge].name}
          {!isEarned && <span className="sr-only">, not earned yet</span>}
        </p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}
