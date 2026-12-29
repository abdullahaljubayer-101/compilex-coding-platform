import type { WorldNumbers } from "@compilex/shared";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Answers for each of the last days. The highest bar and today have their number, and the table has all of them. */
export function AnswersChart({ days }: { days: WorldNumbers["answers"]["days"] }) {
  const most = Math.max(...days.map(({ total }) => total));
  const highest = days.findIndex(({ total }) => total === most);
  const last = days.length - 1;
  return (
    <figure className="space-y-3">
      <figcaption className="font-medium">Answers on each of the last {days.length} days</figcaption>
      <div role="img" aria-label={`Bars for ${days.length} days. The most on one day are ${most}. The table below has every number.`} className="flex items-end gap-0.5 sm:gap-1.5">
        {days.map(({ day, total, accepted }, index) => (
          <div key={day} title={`${formatDate(day)}: ${total}, right: ${accepted}`} className="group min-w-0 flex-1 text-center text-xs">
            <p className={cn("h-5 text-gray-200", index !== highest && index !== last && "invisible group-hover:visible")}>{total}</p>
            {/* The height is an attribute, because the security headers forbid styles in the page. */}
            <svg viewBox="0 0 10 100" preserveAspectRatio="none" className="h-32 w-full border-b border-compilex-gray-light">
              <rect width="10" height={most === 0 ? 0 : (100 * total) / most} y={most === 0 ? 0 : 100 - (100 * total) / most} className="fill-emerald-400 group-hover:fill-emerald-300" />
            </svg>
          </div>
        ))}
      </div>
      <p className="flex justify-between text-xs text-muted-foreground">
        <span>{shortDay.format(new Date(`${days[0]!.day}T00:00:00Z`))}</span>
        <span>Today</span>
      </p>
      <details className="text-sm">
        <summary className="cursor-pointer rounded-sm text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden">
          Show as a table
        </summary>
        <table className="mt-3 w-full max-w-md text-left">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">Answers</th>
              <th className="py-1 text-right font-medium">Right ones</th>
            </tr>
          </thead>
          <tbody>
            {days.toReversed().map(({ day, total, accepted }) => (
              <tr key={day}>
                <td className="py-1">{formatDate(day)}</td>
                <td className="py-1 text-right tabular-nums">{total}</td>
                <td className="py-1 text-right tabular-nums">{accepted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
