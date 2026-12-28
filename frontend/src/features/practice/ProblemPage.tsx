import { categoryNames, type ProblemDetails } from "@compilex/shared";
import { ArrowDown, ArrowLeft, Clock, Trophy, Zap } from "lucide-react";
import { useRef } from "react";
import { Link, useParams } from "react-router";
import { ApiError } from "@/api/client";
import { useMe } from "@/api/me";
import { useProblem } from "@/api/practice";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatEnd } from "@/lib/dates";
import { BookmarkButton } from "./BookmarkButton";
import { DifficultyBadge, StateMark } from "./ProblemBadges";
import { Related, Solvers } from "./MoreAboutProblem";
import { Solve } from "./Solve";
import { Statement } from "./Statement";

export default function ProblemPage() {
  const { slug = "" } = useParams();
  const { data, error, refetch } = useProblem(slug);
  const isUnknown = error instanceof ApiError && error.code === "not_found";

  return (
    <Page title={data?.title ?? "Problem"}>
      <div className="mx-auto max-w-7xl">
        <TextLink to="/practice" className="mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Practice
        </TextLink>
        {data && <Problem key={data.slug} problem={data} />}
        {!data && !error && <Loading what="the problem" />}
        {!data && isUnknown && <UnknownProblem />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

function Problem({ problem }: { problem: ProblemDetails }) {
  const { user } = useMe();
  const answer = useRef<HTMLDivElement>(null);

  function goToEditor() {
    // The focus goes along, so the keyboard and a screen reader go on from there too. The editor itself does not get it,
    // because a phone would cover half of the page with its keyboard at once.
    answer.current?.focus({ preventScroll: true });
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    answer.current?.scrollIntoView({ behavior: isCalm ? "instant" : "smooth" });
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Panel className="space-y-6 p-4 sm:p-6">
        <Heading problem={problem} />
        {/* On a wide screen the editor is next to the text. Employers have none. */}
        {user?.role !== "employer" && (
          <Button variant="outline" onClick={goToEditor} className="w-full sm:w-auto lg:hidden">
            <ArrowDown aria-hidden /> Go to the editor
          </Button>
        )}
        <Statement problem={problem} />
      </Panel>
      <div ref={answer} tabIndex={-1} className="scroll-mt-24 space-y-6 outline-hidden">
        {/* Another person has other drafts and past answers, also after a change of the role in the demo. */}
        <Solve key={user?.username ?? "nobody"} problem={problem} />
        <Solvers problem={problem} />
        <Related problems={problem.related} />
      </div>
    </div>
  );
}

function Heading({ problem }: { problem: ProblemDetails }) {
  const { title, difficulty, category, minutes, xp, state, weekly } = problem;
  return (
    <header className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-bold text-balance md:text-3xl">{title}</h1>
        <BookmarkButton problem={problem} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <DifficultyBadge difficulty={difficulty} />
        <span>{categoryNames[category]}</span>
        <span className="flex items-center gap-1.5">
          <Zap className="size-4" aria-hidden /> {xp} XP
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="size-4" aria-hidden /> About {minutes} minutes
        </span>
        <StateMark state={state} />
      </div>
      {weekly && (
        <p className="flex gap-3 rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm leading-6 text-amber-100">
          <Trophy className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden />
          <span>
            {weekly.hasBonus
              ? "This is the challenge of the week, and you have the bonus already."
              : `This is the challenge of the week. A right answer until ${formatEnd(weekly.endsAt)} brings ${weekly.bonusXp} XP extra.`}
          </span>
        </p>
      )}
    </header>
  );
}

function UnknownProblem() {
  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-3xl font-bold text-balance">This problem does not exist</h1>
      <p className="text-muted-foreground">The address may have a mistake in it.</p>
      <Button asChild>
        <Link to="/practice">See all problems</Link>
      </Button>
    </div>
  );
}
