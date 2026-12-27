import type { WeeklyChallengeDetails } from "@compilex/shared";
import { CircleCheck, Trophy } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatEnd } from "@/lib/dates";
import { DifficultyBadge } from "./ProblemBadges";

export function WeeklyChallenge({ challenge }: { challenge: WeeklyChallengeDetails }) {
  const { slug, title, summary, difficulty, xp, bonusXp, endsAt, solvedBy, hasBonus } = challenge;
  return (
    <Panel aria-labelledby="weekly" className="space-y-4 border-compilex-red/50 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Trophy className="size-5 text-amber-300" aria-hidden />
        <h2 id="weekly" className="text-lg font-semibold">
          Challenge of the week
        </h2>
        <DifficultyBadge difficulty={difficulty} />
      </div>
      <div className="space-y-1">
        <p className="text-xl font-bold text-white">{title}</p>
        <p className="text-gray-300">{summary}</p>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        A right answer brings {bonusXp} XP extra, on top of the {xp} XP for solving it the first time. It ends on{" "}
        <time dateTime={endsAt}>{formatEnd(endsAt)}</time>. This week, {solvedBy === 1 ? "1 person has" : `${solvedBy} people have`}{" "}
        solved it, sample people included.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button asChild variant={hasBonus ? "outline" : "default"}>
          <Link to={`/practice/problem/${slug}`}>{hasBonus ? "Look at it again" : "Take the challenge"}</Link>
        </Button>
        {hasBonus && (
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-400">
            <CircleCheck className="size-4" aria-hidden /> You have the bonus
          </p>
        )}
      </div>
    </Panel>
  );
}
