import { categoryNames, type ProblemDetails } from "@compilex/shared";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { formatAgo } from "@/lib/dates";
import { DifficultyBadge, StateMark } from "./ProblemBadges";

export function Solvers({ problem: { solvedBy, lastSolvers } }: { problem: ProblemDetails }) {
  if (solvedBy === 0) return null;
  return (
    <Panel aria-labelledby="solvers" className="space-y-4 p-4 sm:p-6">
      <h2 id="solvers" className="text-lg font-semibold">
        Solved by {solvedBy === 1 ? "1 person" : `${solvedBy} people`}
      </h2>
      <ul className="space-y-3">
        {lastSolvers.map(({ username, displayName, isSample, solvedAt }) => (
          <li key={username} className="flex items-center gap-3">
            <Initials name={displayName} className="size-9 text-xs" />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
              <TextLink to={`/people/${username}`} className="truncate no-underline hover:underline">
                {displayName}
              </TextLink>
              {isSample && <SampleBadge />}
            </div>
            <time dateTime={solvedAt} className="shrink-0 text-sm text-muted-foreground">
              {formatAgo(solvedAt)}
            </time>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Related({ problems }: { problems: ProblemDetails["related"] }) {
  if (problems.length === 0) return null;
  return (
    <Panel aria-labelledby="related" className="space-y-4 p-4 sm:p-6">
      <h2 id="related" className="text-lg font-semibold">
        Related problems
      </h2>
      <ul className="space-y-4">
        {problems.map(({ slug, title, category, difficulty, state }) => (
          <li key={slug} className="space-y-1.5">
            <TextLink to={`/practice/problem/${slug}`}>{title}</TextLink>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <DifficultyBadge difficulty={difficulty} />
              <span>{categoryNames[category]}</span>
              <StateMark state={state} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
