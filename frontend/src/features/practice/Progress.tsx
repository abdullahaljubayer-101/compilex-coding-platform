import type { ProblemList } from "@compilex/shared";
import { Link, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { withNext } from "@/lib/next-path";

export function Progress({ progress, total }: { progress: ProblemList["progress"]; total: number }) {
  const location = useLocation();
  if (!progress) {
    return (
      <Panel aria-labelledby="progress" className="flex flex-col items-start gap-4 sm:p-6">
        <h2 id="progress" className="text-lg font-semibold">
          Your progress
        </h2>
        <p className="flex-1 text-gray-300">
          Everyone can read the problems. To run your code, open the demo with one click. It needs no account.
        </p>
        <Button asChild>
          <Link to={withNext("/demo", location)}>Try the demo</Link>
        </Button>
      </Panel>
    );
  }
  const { solved, xp } = progress;
  return (
    <Panel aria-labelledby="progress" className="flex flex-col justify-between gap-5 sm:p-6">
      <h2 id="progress" className="text-lg font-semibold">
        Your progress
      </h2>
      <dl className="grid grid-cols-2 gap-4">
        <div className="flex flex-col-reverse">
          <dt className="text-sm text-muted-foreground">Problems solved</dt>
          <dd className="text-3xl font-bold">
            {solved} <span className="text-lg font-medium text-muted-foreground">of {total}</span>
          </dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-sm text-muted-foreground">XP</dt>
          <dd className="text-3xl font-bold">{xp.toLocaleString("en")}</dd>
        </div>
      </dl>
      {/* One piece for each problem. The numbers above say the same in words. */}
      <div aria-hidden className="flex gap-1">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={index < solved ? "h-2 flex-1 rounded-full bg-emerald-400" : "h-2 flex-1 rounded-full bg-compilex-gray-dark"} />
        ))}
      </div>
    </Panel>
  );
}
