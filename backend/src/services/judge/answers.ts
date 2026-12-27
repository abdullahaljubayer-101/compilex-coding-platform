import { judgeResultSchema, type JobEvent, type JudgeResult } from "@compilex/shared";
import { isDemoUser } from "../../policies/permissions.ts";
import type { Clock } from "../../ports/clock.ts";
import type { SavedResultRepository } from "../../ports/saved-result-repository.ts";
import type { Secrets } from "../secrets.ts";
import type { CodeRunService } from "./code-runs.ts";
import { giveVerdict, jobFor, type Answer } from "./judge.ts";
import type { ProblemToJudge } from "./problem.ts";
import type { Runner } from "./quota.ts";

/** Judges an answer to a task or to a problem. The same answer to the same tests uses a machine only once. */
export interface AnswerJudge {
  /**
   * `examples` runs only the tests that everyone can see. `finish` gets the result before anybody else, also when the
   * visitor has left the page in the meantime. What it returns is sent to the page.
   */
  judge<Result>(
    request: { runner: Runner; problem: ProblemToJudge; answer: Answer; mode: "examples" | "all" },
    finish: (result: JudgeResult) => Promise<Result> | Result,
  ): AsyncIterable<JobEvent<Result>>;
}

interface Parts {
  codeRuns: CodeRunService;
  savedResults: SavedResultRepository;
  secrets: Secrets;
  clock: Clock;
}

/** On a busy machine, a program can miss the time limit by bad luck. Then the next try must run again. */
const worthSaving = (result: JudgeResult) => result.verdict !== "time_limit";

export function createAnswerJudge({ codeRuns, savedResults, secrets, clock }: Parts): AnswerJudge {
  return {
    async *judge({ runner, problem, answer, mode }, finish) {
      const tests = problem.tests.filter(({ isHidden }) => mode === "all" || !isHidden);
      const job = jobFor(problem, answer, tests);
      await codeRuns.countRequest(runner);

      // Demo visitors and real people never share anything, not even how fast an answer comes.
      const pool = isDemoUser(runner.user) ? "demo" : "live";
      const key = secrets.hash("saved-result", pool, problem.version, mode, answer.language, answer.code);
      const saved = await savedResults.find(key);
      if (saved) {
        const result = await finish(judgeResultSchema.parse(JSON.parse(saved)));
        yield { event: "done", result, isSaved: true, runsLeftToday: await codeRuns.runsLeftToday(runner) };
        return;
      }

      yield* codeRuns.start(runner, job, async (report) => {
        const result = giveVerdict(problem, tests, report);
        if (worthSaving(result)) await savedResults.save(key, JSON.stringify(result), clock());
        return finish(result);
      });
    },
  };
}
