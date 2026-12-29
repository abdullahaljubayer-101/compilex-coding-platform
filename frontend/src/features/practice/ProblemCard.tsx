import { categoryNames, type ProblemSummary } from "@compilex/shared";
import { Clock, Users, Zap } from "lucide-react";
import { Link } from "react-router";
import { BookmarkButton } from "./BookmarkButton";
import { DifficultyBadge, StateMark } from "./ProblemBadges";

/** On a phone it shows less, because the list is long. The page of the problem has everything. */
export function ProblemCard({ problem }: { problem: ProblemSummary }) {
  const { slug, title, summary, category, difficulty, minutes, xp, solvedBy, state } = problem;
  return (
    <li className="relative flex flex-col gap-2 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-4 sm:gap-3 sm:p-5 transition-colors focus-within:border-compilex-red-light hover:border-compilex-red-light">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-lg leading-7 font-semibold">
          {/* The link covers the whole card. The bookmark lies above it. */}
          <Link
            to={`/practice/problem/${slug}`}
            className="rounded-sm text-white after:absolute after:inset-0 after:rounded-xl focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {title}
          </Link>
        </h3>
        <div className="relative -mt-1.5 -mr-2 shrink-0">
          <BookmarkButton problem={problem} />
        </div>
      </div>
      <p className="flex-1 text-gray-300">{summary}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <DifficultyBadge difficulty={difficulty} />
        <span>{categoryNames[category]}</span>
        <span className="flex items-center gap-1.5 sm:hidden">
          <Zap className="size-4" aria-hidden /> {xp} XP
        </span>
        <StateMark state={state} />
      </div>
      <ul className="hidden flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground sm:flex">
        <li className="flex items-center gap-1.5">
          <Zap className="size-4" aria-hidden /> {xp} XP
        </li>
        <li className="flex items-center gap-1.5">
          <Clock className="size-4" aria-hidden /> About {minutes} minutes
        </li>
        <li className="flex items-center gap-1.5">
          <Users className="size-4" aria-hidden /> Solved by {solvedBy}
        </li>
      </ul>
    </li>
  );
}
