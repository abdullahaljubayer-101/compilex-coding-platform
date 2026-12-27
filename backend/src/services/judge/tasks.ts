import { judgeResultSchema, type Answer, type JobEvent, type JudgeResult, type TaskDetails, type TaskList } from "@compilex/shared";
import { tasks as allTasks } from "../../../content/tasks/index.ts";
import type { Task } from "../../../content/tasks/task.ts";
import { AppError } from "../../app-error.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import type { Clock } from "../../ports/clock.ts";
import type { SavedResultRepository } from "../../ports/saved-result-repository.ts";
import type { Secrets } from "../secrets.ts";
import type { CodeRunService } from "./code-runs.ts";
import { giveVerdict, jobFor } from "./judge.ts";
import { prepareTask } from "./prepare-task.ts";
import type { ProblemToJudge } from "./problem.ts";
import type { Runner } from "./quota.ts";

/** The three small tasks of the compiler page. */
export interface TaskService {
  list(): TaskList;
  read(slug: string): TaskDetails;
  /** `examples` runs only the tests that everyone can see. */
  judge(runner: Runner, slug: string, answer: Answer, mode: "examples" | "all"): AsyncIterable<JobEvent<JudgeResult>>;
}

interface Parts {
  codeRuns: CodeRunService;
  savedResults: SavedResultRepository;
  secrets: Secrets;
  clock: Clock;
  testSeed: string;
}

/** On a busy machine, a program can miss the time limit by bad luck. Then the next try must run again. */
const worthSaving = (result: JudgeResult) => result.verdict !== "time_limit";

export function createTaskService({ codeRuns, savedResults, secrets, clock, testSeed }: Parts): TaskService {
  const tasks = new Map(allTasks.map((task) => [task.slug, { task, problem: prepareTask(task, testSeed) }]));

  function find(slug: string): { task: Task; problem: ProblemToJudge } {
    const found = tasks.get(slug);
    if (!found) throw new AppError("not_found", "This task does not exist.");
    return found;
  }

  return {
    list: () => ({ tasks: [...tasks.values()].map(({ task }) => ({ slug: task.slug, title: task.title, languages: languagesOf(task) })) }),

    read(slug) {
      const { task, problem } = find(slug);
      const { title, statement, starters } = task;
      return {
        ...{ slug, title, statement, starters },
        languages: languagesOf(task),
        examples: problem.tests.filter(({ isHidden }) => !isHidden).map(({ input, expected }) => ({ input, expected })),
        hiddenTests: problem.tests.filter(({ isHidden }) => isHidden).length,
      };
    },

    async *judge(runner, slug, answer, mode) {
      const { problem } = find(slug);
      const tests = problem.tests.filter(({ isHidden }) => mode === "all" || !isHidden);
      const job = jobFor(problem, answer, tests);
      await codeRuns.countRequest(runner);

      // Demo visitors and real people never share anything, not even how fast an answer comes.
      const pool = isDemoUser(runner.user) ? "demo" : "live";
      const key = secrets.hash("saved-result", pool, problem.version, mode, answer.language, answer.code);
      const saved = await savedResults.find(key);
      if (saved) {
        const result = judgeResultSchema.parse(JSON.parse(saved));
        yield { event: "done", result, isSaved: true, runsLeftToday: await codeRuns.runsLeftToday(runner) };
        return;
      }

      yield* codeRuns.start(runner, job, async (report) => {
        const result = giveVerdict(problem, tests, report);
        if (worthSaving(result)) await savedResults.save(key, JSON.stringify(result), clock());
        return result;
      });
    },
  };
}

const languagesOf = ({ kind }: Task): TaskList["tasks"][number]["languages"] =>
  kind.type === "program" ? [...kind.languages] : [kind.type === "sql" ? "sql" : "javascript"];
