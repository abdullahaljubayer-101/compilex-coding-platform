import type { ProblemSummary } from "@compilex/shared";
import type { Problem } from "../../../content/problems/problem.ts";
import { problems as allProblems } from "../../../content/problems/index.ts";
import { AppError } from "../../app-error.ts";
import { prepareProblem } from "../judge/prepare.ts";
import type { ProblemToJudge } from "../judge/problem.ts";

/** All problems and their tests. */
export interface Catalog {
  readonly all: readonly Problem[];
  /** Throws when there is no such problem. */
  find(slug: string): Problem;
  /** With the hidden tests, so only for the judge. */
  prepare(slug: string): ProblemToJudge;
}

export function createCatalog(testSeed: string): Catalog {
  const bySlug = new Map(allProblems.map((problem) => [problem.slug, problem]));
  const prepared = new Map<string, ProblemToJudge>();

  function find(slug: string): Problem {
    const problem = bySlug.get(slug);
    if (!problem) throw new AppError("not_found", "This problem does not exist.");
    return problem;
  }

  return {
    all: allProblems,
    find,
    // Making the big tests takes a moment, so it happens only when somebody needs them.
    prepare(slug) {
      const problem = prepared.get(slug) ?? prepareProblem(find(slug), testSeed);
      prepared.set(slug, problem);
      return problem;
    },
  };
}

/** Others with the same tags, or at least from the same area. */
export function relatedTo(problem: Problem, all: readonly Problem[]): Problem[] {
  const closeness = (other: Problem) =>
    other.tags.filter((tag) => problem.tags.includes(tag)).length * 2 + (other.category === problem.category ? 1 : 0);
  return all
    .filter((other) => other !== problem && closeness(other) > 0)
    .toSorted((a, b) => closeness(b) - closeness(a))
    .slice(0, 3);
}

const recommendedCount = 4;
const ease = { easy: 0, medium: 1, hard: 2 };

/** One simple rule that the page explains: what is not solved yet, from the areas with the fewest solved ones, easy first. */
export function recommend(problems: Pick<ProblemSummary, "slug" | "category" | "difficulty" | "state">[]): string[] {
  const solvedIn = (category: string) =>
    problems.filter((problem) => problem.category === category && problem.state === "solved").length;
  return problems
    .filter(({ state }) => state !== "solved")
    .toSorted((a, b) => solvedIn(a.category) - solvedIn(b.category) || ease[a.difficulty] - ease[b.difficulty])
    .slice(0, recommendedCount)
    .map(({ slug }) => slug);
}
