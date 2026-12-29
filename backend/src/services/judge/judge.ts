import type { JudgeResult, Language, TestResult, Verdict } from "@compilex/shared";
import { fieldError } from "../../app-error.ts";
import { limitsFor } from "../../policies/run-limits.ts";
import type { Program, ProgramResult, RunJob, RunReport } from "../../ports/code-runner.ts";
import { isRight } from "./checkers.ts";
import type { ProblemTest, ProblemToJudge } from "./problem.ts";

export interface Answer {
  language: Language | "sql";
  code: string;
}

/** The languages in which a problem can be answered. */
export function languagesOf({ kind }: Pick<ProblemToJudge, "kind">): Answer["language"][] {
  if (kind.type === "program") return [...kind.languages];
  return [kind.type === "sql" ? "sql" : "javascript"];
}

/** Turns an answer into a job for the runner. The expected outputs are not part of it. */
export function jobFor(problem: ProblemToJudge, answer: Answer, tests: ProblemTest[]): RunJob {
  const program = programFor(problem, answer);
  return { program, inputs: tests.map(({ input }) => input), limits: limitsFor(program) };
}

function programFor({ kind }: ProblemToJudge, { language, code }: Answer): Program {
  if (kind.type === "sql" && language === "sql") return { kind: "sql", code };
  if (kind.type === "function" && language === "javascript") return { kind: "function", name: kind.name, code };
  if (kind.type === "program" && language !== "sql" && kind.languages.includes(language)) {
    return { kind: "program", language, code };
  }
  throw fieldError("language", "This problem does not offer this language.");
}

/** Compares what the runner reports with the expected outputs. Nothing of a hidden test gets into the result. */
export function giveVerdict({ checker }: ProblemToJudge, tests: ProblemTest[], report: RunReport): JudgeResult {
  const statuses = tests.map((test, index) => {
    if (report.compileError !== null) return "not_run";
    const result = report.results[index];
    return result ? statusOf(checker, test, result) : "not_run";
  });
  const passed = statuses.filter((status) => status === "accepted").length;

  return {
    verdict: report.compileError !== null ? "compile_error" : firstProblem(statuses),
    passed,
    total: tests.length,
    compileMessage: report.compileError,
    tests: tests.map((test, index) => describeTest(test, index, statuses[index]!, report.results[index])),
    cpuMs: largest(report.results.map(({ cpuMs }) => cpuMs)),
    memoryMb: largest(report.results.map(({ memoryMb }) => memoryMb)),
  };
}

function statusOf(checker: ProblemToJudge["checker"], test: ProblemTest, { outcome, output }: ProgramResult): Verdict {
  if (outcome === "crashed") return "runtime_error";
  if (outcome !== "finished") return outcome;
  return isRight(checker, test.expected, output) ? "accepted" : "wrong_answer";
}

/** Accepted only when every single test passed. A test that did not run is never a success. */
function firstProblem(statuses: TestResult["status"][]): Verdict {
  const problem = statuses.find((status) => status !== "accepted");
  if (problem === undefined && statuses.length > 0) return "accepted";
  // The runner stops after a run that did not end well, so this happens only when all time was used up.
  return problem === undefined || problem === "not_run" ? "time_limit" : problem;
}

function describeTest(
  { isHidden, input, expected }: ProblemTest,
  index: number,
  status: TestResult["status"],
  result: ProgramResult | undefined,
): TestResult {
  const details = isHidden
    ? null
    : { input, expected, output: shorten(result?.output ?? ""), errors: shorten(result?.errors ?? "") };
  return { number: index + 1, isHidden, status, details };
}

/** Results are saved, and nobody reads more than this to find a mistake. */
const shorten = (text: string) => (text.length > 2_000 ? `${text.slice(0, 2_000)}\n… and more` : text);

function largest(numbers: (number | null)[]): number | null {
  const known = numbers.filter((number) => number !== null);
  return known.length > 0 ? Math.max(...known) : null;
}
