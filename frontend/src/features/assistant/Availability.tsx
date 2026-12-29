import type { AssistantStatus } from "@compilex/shared";
import { Notice } from "@/components/Notice";
import { formatMoment } from "@/lib/dates";
import { count } from "@/lib/utils";

/** How many questions are left, or why there are none and when it goes on. */
export function Availability({ status: { state, message, backAt, leftToday } }: { status: AssistantStatus }) {
  if (state === "ready") return <p className="text-sm text-muted-foreground">{count(leftToday, "question")} left today</p>;
  return (
    <Notice>
      <p>{message}</p>
      {backAt && <p>It works again on {formatMoment(backAt)}, and the rest of the site works as usual.</p>}
    </Notice>
  );
}
