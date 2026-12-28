import type { ProblemList, Standing } from "@compilex/shared";
import { Link, useLocation } from "react-router";
import { useMe } from "@/api/me";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { describeStreak } from "@/features/ranking/describe";
import { Figure } from "@/features/ranking/Figure";
import { LevelMeter } from "@/features/ranking/LevelMeter";
import { withNext } from "@/lib/next-path";

export function Progress({ progress, total }: { progress: ProblemList["progress"]; total: number }) {
  const location = useLocation();
  const { user } = useMe();
  return (
    <Panel aria-labelledby="progress" className="flex flex-col justify-between gap-5 sm:p-6">
      <h2 id="progress" className="text-lg font-semibold">
        Your progress
      </h2>
      {!progress && (
        <>
          <p className="flex-1 text-gray-300">
            Everyone can read the problems. To run your code, open the demo with one click. It needs no account.
          </p>
          <Button asChild className="self-start">
            <Link to={withNext("/demo", location)}>Try the demo</Link>
          </Button>
        </>
      )}
      {progress?.standing && <Learner solved={progress.solved} total={total} standing={progress.standing} />}
      {progress && !progress.standing && (
        <>
          {user?.role === "admin" && (
            <dl>
              <Figure label="Problems solved" value={progress.solved} of={total} />
            </dl>
          )}
          <p className="flex-1 text-gray-300">
            {user?.role === "admin"
              ? "You can solve every problem. Points, levels and streaks belong to learners."
              : "As an employer you can read every problem. Points, levels and streaks belong to learners."}
          </p>
        </>
      )}
    </Panel>
  );
}

function Learner({ solved, total, standing: { xp, rank, people, streak } }: { solved: number; total: number; standing: Standing }) {
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
        <Figure label="Problems solved" value={solved} of={total} />
        <Figure label="XP" value={xp} />
        <Figure label="Day streak" value={streak.current} />
        <Figure label="Place" value={rank ?? "None yet"} of={rank === null ? undefined : people} />
      </dl>
      <LevelMeter xp={xp} />
      <p className="text-sm text-muted-foreground">
        {describeStreak(streak)} <TextLink to="/leaderboard">See the leaderboard</TextLink>
      </p>
    </>
  );
}
