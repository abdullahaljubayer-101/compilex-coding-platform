import type { Answer, JobEvent, JudgeResult, TaskDetails, TaskList } from "@compilex/shared";
import { tasks as allTasks } from "../../../content/tasks/index.ts";
import type { Task } from "../../../content/tasks/task.ts";
import { AppError } from "../../app-error.ts";
import type { AnswerJudge } from "./answers.ts";
import { languagesOf } from "./judge.ts";
import { prepareTask } from "./prepare.ts";
import type { ProblemToJudge } from "./problem.ts";
import type { Runner } from "./quota.ts";

/** The three small tasks of the compiler page. */
export interface TaskService {
  list(): TaskList;
  read(slug: string): TaskDetails;
  /** `examples` runs only the tests that everyone can see. */
  judge(runner: Runner, slug: string, answer: Answer, mode: "examples" | "all"): AsyncIterable<JobEvent<JudgeResult>>;
}

export function createTaskService(answers: AnswerJudge, testSeed: string): TaskService {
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

    judge: (runner, slug, answer, mode) => answers.judge({ runner, problem: find(slug).problem, answer, mode }, (result) => result),
  };
}
