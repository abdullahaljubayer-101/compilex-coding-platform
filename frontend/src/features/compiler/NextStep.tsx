import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { useProblems } from "@/api/practice";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { DifficultyBadge } from "@/features/practice/ProblemBadges";

/** Where to go after a few programs. The link to all problems is there even when the list cannot be read. */
export function NextStep() {
  const { data } = useProblems();
  const ideas = (data?.recommended ?? []).slice(0, 3).flatMap((slug) => data?.problems.find((problem) => problem.slug === slug) ?? []);
  return (
    <Panel aria-labelledby="next-step" className="mt-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 id="next-step" className="text-2xl font-bold">
            Ready for a real problem?
          </h2>
          <p className="max-w-2xl text-muted-foreground">
            On the practice page, tests tell you whether your code is right, and every solved problem brings you points.
          </p>
        </div>
        <Button asChild>
          <Link to="/practice">{data ? `See all ${data.problems.length} problems` : "See all problems"}</Link>
        </Button>
      </div>
      {ideas.length > 0 && (
        <ul aria-label="Good ones to begin with" className="grid gap-4 md:grid-cols-3">
          {ideas.map(({ slug, title, difficulty }) => (
            <li key={slug}>
              <Link
                to={`/practice/problem/${slug}`}
                className="group flex h-full items-center gap-3 rounded-lg border border-compilex-gray-light bg-compilex-dark p-4 transition-colors hover:border-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
              >
                <span className="min-w-0 flex-1 font-medium text-white">{title}</span>
                <DifficultyBadge difficulty={difficulty} />
                <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-white" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
