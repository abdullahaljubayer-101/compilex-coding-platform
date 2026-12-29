import { describe, expect, it } from "vitest";
import type { ProgramResult, RunReport } from "../../src/ports/code-runner.ts";
import { isRight } from "../../src/services/judge/checkers.ts";
import { giveVerdict, jobFor } from "../../src/services/judge/judge.ts";
import type { ProblemToJudge } from "../../src/services/judge/problem.ts";

const problem: ProblemToJudge = {
  version: "1",
  kind: { type: "program", languages: ["python", "c"] },
  checker: "text",
  tests: [
    { input: "visible input", expected: "one", isHidden: false },
    { input: "secret input A", expected: "secret answer A", isHidden: true },
    { input: "secret input B", expected: "secret answer B", isHidden: true },
  ],
};
const ran = (changes: Partial<ProgramResult> = {}): ProgramResult => ({
  outcome: "finished",
  output: "one\n",
  errors: "",
  exitCode: 0,
  signal: null,
  cpuMs: 10,
  memoryMb: null,
  ...changes,
});
const judge = (results: ProgramResult[], compileError: string | null = null) =>
  giveVerdict(problem, problem.tests, { compileError, results, cpuMs: 1 } satisfies RunReport);

describe("a verdict", () => {
  const right = [ran(), ran({ output: "secret answer A", cpuMs: 30 }), ran({ output: "secret answer B", memoryMb: 12 })];

  it("is accepted only when every test passed", () => {
    expect(judge(right)).toMatchObject({ verdict: "accepted", passed: 3, total: 3, cpuMs: 30, memoryMb: 12 });
    expect(judge(right.slice(0, 2))).toMatchObject({ verdict: "time_limit", passed: 2 });
    expect(judge([]).verdict).not.toBe("accepted");
    expect(giveVerdict(problem, [], { compileError: null, results: [], cpuMs: 0 }).verdict).not.toBe("accepted");
  });

  it.each([
    [ran({ output: "no" }), "wrong_answer"],
    [ran({ outcome: "crashed", output: "secret answer A", exitCode: 1 }), "runtime_error"],
    [ran({ outcome: "time_limit", output: "secret answer A" }), "time_limit"],
    [ran({ outcome: "memory_limit" }), "memory_limit"],
    [ran({ outcome: "output_limit" }), "output_limit"],
  ] as const)("names the first problem", (result, verdict) => {
    const { verdict: given, passed, tests } = judge([ran(), result]);
    expect([given, passed]).toEqual([verdict, 1]);
    expect(tests.map(({ status }) => status)).toEqual(["accepted", verdict, "not_run"]);
  });

  it("shows what the compiler says, and no test counts", () => {
    const result = judge([], "main.c:1: error");
    expect(result).toMatchObject({ verdict: "compile_error", passed: 0, compileMessage: "main.c:1: error" });
    expect(result.tests.every(({ status }) => status === "not_run")).toBe(true);
  });

  it("shows the visible tests, and nothing of a hidden one", () => {
    const echo = ran({ outcome: "crashed", output: "secret input A", errors: "secret input A", exitCode: 1 });
    const result = judge([ran(), echo]);
    expect(result.tests[0]!.details).toEqual({ input: "visible input", expected: "one", output: "one\n", errors: "" });
    expect(result.tests[1]).toEqual({ number: 2, isHidden: true, status: "runtime_error", details: null });
    expect(JSON.stringify(result)).not.toContain("secret");
  });
});

describe("a job for the runner", () => {
  it("holds the inputs and never an expected output", () => {
    const job = JSON.stringify(jobFor(problem, { language: "c", code: "int main() {}" }, problem.tests));
    expect(job).toContain("secret input B");
    expect(job).not.toContain("secret answer");
  });

  it("is refused for a language that the problem does not offer", () => {
    for (const language of ["java", "sql"] as const) {
      expect(() => jobFor(problem, { language, code: "x" }, problem.tests)).toThrow("Please check the marked fields.");
    }
  });
});

describe("an output is compared", () => {
  it.each([
    ["1 2\n3", "1 2  \n3\n\n", true],
    ["1 2\n3", "1 2\r\n3\r\n", true],
    ["1 2\n3", "1 2 3", false],
    ["1 2\n3", " 1 2\n3", false],
    ["1", "1\n\n1", false],
    ["yes", "Yes", false],
    ["", "\n", true],
  ])("as text: %j and %j", (expected, output, same) => expect(isRight("text", expected, output)).toBe(same));

  it.each([
    [`{"a":1,"b":[2]}`, `{ "b": [2], "a": 1 }\n`, true],
    ["[1,2]", "[2,1]", false],
    ["1", `"1"`, false],
    ["null", "undefined", false],
    ["[]", "note\n[]", false],
  ])("as JSON: %j and %j", (expected, output, same) => expect(isRight("json", expected, output)).toBe(same));

  const rows = `["name"]\n["Asha"]\n["Bilal"]`;
  it.each([
    ["rows", `["who"]\n["Bilal"]\n["Asha"]\n`, true],
    ["rows", `["who"]\n["Bilal"]\n["Bilal"]\n["Asha"]\n`, false],
    ["rows", `["who"]\n["Asha"]\n`, false],
    ["ordered_rows", `["who"]\n["Asha"]\n["Bilal"]\n`, true],
    ["ordered_rows", `["who"]\n["Bilal"]\n["Asha"]\n`, false],
    ["rows", "", false],
    ["rows", "no rows", false],
  ] as const)("as %s: %j", (checker, output, same) => expect(isRight(checker, rows, output)).toBe(same));

  it("as rows without any row: the number of columns still counts", () => {
    expect(isRight("rows", `["name"]`, `["who"]\n`)).toBe(true);
    expect(isRight("rows", `["name"]`, `["who","age"]\n`)).toBe(false);
  });
});
