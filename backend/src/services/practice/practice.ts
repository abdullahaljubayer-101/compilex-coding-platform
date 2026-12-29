import { xpFor, type ProblemDetails, type ProblemList, type ProblemSummary } from "@compilex/shared";
import type { Problem } from "../../../content/problems/problem.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { languagesOf } from "../judge/judge.ts";
import type { ContentViews } from "../content/views.ts";
import { recommend, relatedTo, type Catalog } from "./catalog.ts";
import type { RankingService } from "../ranking/ranking.ts";
import type { WeeklyChallenges } from "./weekly.ts";

/** What the practice pages show. Everything here can be read by everyone. */
export interface PracticeService {
  list(scope: Scope, reader: User | null): Promise<ProblemList>;
  read(scope: Scope, reader: User | null, slug: string): Promise<ProblemDetails>;
}

interface Parts {
  catalog: Pick<Catalog, "prepare">;
  content: ContentViews;
  weekly: WeeklyChallenges;
  ranking: RankingService;
  repositories: Repositories;
  clock: Clock;
}

const solversShown = 5;

export function createPracticeService({ catalog, content, weekly, ranking, repositories, clock }: Parts): PracticeService {
  const { submissions, bookmarks, xp } = repositories;

  async function summarize(scope: Scope, reader: User | null): Promise<(problem: Problem) => ProblemSummary> {
    const [solvers, progress, marked] = await Promise.all([
      submissions.countSolvers(scope),
      reader && submissions.progress(reader.id),
      reader && bookmarks.list(reader.id, "problem"),
    ]);
    const states = new Map(progress?.map(({ problemSlug, isSolved }) => [problemSlug, isSolved ? "solved" : "tried"] as const));
    return ({ slug, title, summary, category, difficulty, minutes }) => ({
      ...{ slug, title, summary, category, difficulty, minutes },
      xp: xpFor[difficulty],
      solvedBy: solvers.get(slug) ?? 0,
      state: states.get(slug) ?? null,
      isBookmarked: marked?.includes(slug) ?? false,
    });
  }

  const hasBonus = async (reader: User | null, slug: string) =>
    reader !== null && (await xp.has(reader.id, "weekly_bonus", slug));

  return {
    async list(scope, reader) {
      const [view, toSummary] = await Promise.all([content.of(scope), summarize(scope, reader)]);
      const problems = view.problems.map(toSummary);
      const { problemSlug, bonusXp, startsAt, endsAt } = await weekly.at(clock());
      const { slug, title, summary, difficulty } = view.findAnyProblem(problemSlug);
      return {
        problems,
        recommended: recommend(problems),
        weekly: {
          ...{ slug, title, summary, difficulty, bonusXp },
          xp: xpFor[difficulty],
          endsAt: endsAt.toISOString(),
          solvedBy: await xp.count(scope, "weekly_bonus", slug, startsAt),
          hasBonus: await hasBonus(reader, slug),
        },
        progress: reader && {
          solved: problems.filter(({ state }) => state === "solved").length,
          standing: await ranking.standing(scope, reader, reader),
        },
      };
    },

    async read(scope, reader, slug) {
      const view = await content.of(scope);
      const problem = view.findProblem(slug);
      const { statement, given, wanted, limits, hints, starters, examples } = problem;
      const toSummary = await summarize(scope, reader);
      const [solvers, challenge] = await Promise.all([
        submissions.lastSolvers(scope, slug, solversShown),
        weekly.at(clock()),
      ]);
      return {
        ...toSummary(problem),
        ...{ statement, given, wanted, limits, hints, starters },
        languages: languagesOf(problem),
        functionName: problem.kind.type === "function" ? problem.kind.name : null,
        examples: examples.map(({ tables = null, ...example }) => ({ ...example, tables })),
        hiddenTests: catalog.prepare(slug).tests.filter(({ isHidden }) => isHidden).length,
        related: relatedTo(problem, view.problems)
          .map(toSummary)
          .map(({ slug, title, category, difficulty, state }) => ({ slug, title, category, difficulty, state })),
        lastSolvers: solvers.map(({ solvedAt, ...person }) => ({ ...person, solvedAt: solvedAt.toISOString() })),
        weekly:
          challenge.problemSlug === slug
            ? { bonusXp: challenge.bonusXp, endsAt: challenge.endsAt.toISOString(), hasBonus: await hasBonus(reader, slug) }
            : null,
      };
    },
  };
}
