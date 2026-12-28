import { randomUUID } from "node:crypto";
import {
  judgeResultSchema,
  xpFor,
  type JobEvent,
  type JudgeResult,
  type Solution,
  type SubmissionResult,
  type submissionListSchema,
  type submissionSchema,
} from "@compilex/shared";
import type { z } from "zod";
import { AppError } from "../../app-error.ts";
import { canEarn } from "../../policies/permissions.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { SubmissionSummary } from "../../ports/submission-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import type { AnswerJudge } from "../judge/answers.ts";
import type { Runner } from "../judge/quota.ts";
import type { Secrets } from "../secrets.ts";
import { dayOf } from "../days.ts";
import type { Catalog } from "./catalog.ts";
import type { WeeklyChallenges } from "./weekly.ts";

/** Running and handing in answers to problems, and looking at the own ones again. */
export interface SolutionService {
  /** Only the examples. Nothing is kept. */
  run(runner: Runner, slug: string, solution: Solution): AsyncIterable<JobEvent<JudgeResult>>;
  /** All tests. The answer is kept, and the first right one brings points. */
  submit(scope: Scope, runner: Runner, slug: string, solution: Solution): AsyncIterable<JobEvent<SubmissionResult>>;
  list(user: User, slug: string): Promise<z.infer<typeof submissionListSchema>>;
  /** The answer of somebody else does not exist for the reader. */
  read(user: User, id: string): Promise<z.infer<typeof submissionSchema>>;
}

interface Parts {
  catalog: Catalog;
  weekly: WeeklyChallenges;
  answers: AnswerJudge;
  database: Database;
  secrets: Secrets;
  clock: Clock;
}

const shownAtOnce = 20;

export function createSolutionService({ catalog, weekly, answers, database, secrets, clock }: Parts): SolutionService {
  const { submissions } = database.repositories;

  return {
    run: (runner, slug, answer) =>
      answers.judge({ runner, problem: catalog.prepare(slug), answer, mode: "examples" }, (result) => result),

    async *submit(scope, runner, slug, answer) {
      const problem = catalog.prepare(slug);
      const { difficulty } = catalog.find(slug);
      const { user } = runner;
      // Whoever hands in before the end of the week is in time, however long the judge needs.
      const createdAt = clock();
      const challenge = await weekly.at(createdAt);

      yield* answers.judge({ runner, problem, answer, mode: "all" }, (result) =>
        database.transaction(async (repositories) => {
          const submissionId = await repositories.submissions.save(scope, {
            id: randomUUID(),
            userId: user.id,
            problemSlug: slug,
            problemVersion: problem.version,
            ...answer,
            codeHash: secrets.hash("submission", answer.language, answer.code),
            verdict: result.verdict,
            passed: result.passed,
            total: result.total,
            result: JSON.stringify(result),
            createdAt,
          });
          const award = async (reason: "problem_solved" | "weekly_bonus", amount: number) =>
            (await repositories.xp.add(scope, { userId: user.id, reason, ref: slug, amount, createdAt })) ? amount : 0;
          const earnsPoints = result.verdict === "accepted" && canEarn(user);
          // Also for a problem that was solved before, because practicing it again is practicing too.
          if (earnsPoints) await repositories.activity.add(user.id, dayOf(createdAt));
          return {
            ...result,
            submissionId,
            xp: earnsPoints ? await award("problem_solved", xpFor[difficulty]) : 0,
            bonusXp: earnsPoints && challenge.problemSlug === slug ? await award("weekly_bonus", challenge.bonusXp) : 0,
          };
        }),
      );
    },

    async list(user, slug) {
      catalog.find(slug);
      const found = await submissions.list(user.id, slug, shownAtOnce);
      return { submissions: found.map((submission) => summarize(user, submission)) };
    },

    async read(user, id) {
      const found = isId(id) ? await submissions.find(user.id, id) : null;
      if (!found) throw new AppError("not_found", "This answer does not exist.");
      const result = found.result === null ? null : judgeResultSchema.parse(JSON.parse(found.result));
      return { ...summarize(user, found), code: found.code, result };
    },
  };
}

const summarize = (user: User, { id, language, verdict, passed, total, createdAt }: SubmissionSummary) => ({
  ...{ id, language, verdict, passed, total },
  createdAt: createdAt.toISOString(),
  // Nobody can hand in anything before the account is there.
  isSample: createdAt < user.createdAt,
});

const isId = (text: string) => /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(text);
