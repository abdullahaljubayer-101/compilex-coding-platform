import { languages, type Language } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import type { CodeRunner, Program, RunLimits } from "../../src/ports/code-runner.ts";
import { describeAttacks } from "./attacks.contract.ts";
import { examples } from "./programs.ts";

/** Small numbers, so the tests are quick. */
export const testLimits: RunLimits = {
  cpuMs: 1_000,
  totalCpuMs: 10_000,
  memoryMb: 256,
  outputBytes: 64 * 1024,
  fileMb: 10,
  processes: 64,
  compileCpuMs: 10_000,
  compileMemoryMb: 512,
};

export interface RunnerUnderTest {
  run: (program: Program, inputs?: string[], limits?: Partial<RunLimits>) => ReturnType<CodeRunner["run"]>;
  runCode: (language: Language, code: string, inputs?: string[], limits?: Partial<RunLimits>) => ReturnType<CodeRunner["run"]>;
}

export function contractHelpers(runner: CodeRunner): RunnerUnderTest {
  const run: RunnerUnderTest["run"] = (program, inputs = [""], limits = {}) =>
    runner.run({ program, inputs, limits: { ...testLimits, ...limits } });
  return { run, runCode: (language, code, ...rest) => run({ kind: "program", language, code }, ...rest) };
}

/**
 * What every runner must do, in a container on a computer and in a real sandbox.
 * `startCpuMs` is what the start of the machine may add to the time of a job. In a container nobody counts it.
 */
export function describeCodeRunner(name: string, runner: CodeRunner, { startCpuMs = 0 } = {}) {
  const { run, runCode } = contractHelpers(runner);

  describe.each(languages)(`${name} runs %s`, (language) => {
    const { right, wrong, compileError, crash, endless, hungry, loud } = examples[language];

    it.concurrent("and gives back what a right and a wrong program print", async () => {
      const [good, bad] = await Promise.all([
        runCode(language, right, ["1 2", "40 2", "-5 5"]),
        runCode(language, wrong, ["1 2"]),
      ]);
      expect(good.compileError).toBeNull();
      expect(good.results.map(({ outcome, output }) => [outcome, output.trim()])).toEqual([
        ["finished", "3"],
        ["finished", "42"],
        ["finished", "0"],
      ]);
      expect(good.cpuMs).toBeGreaterThan(0);
      expect(bad.results[0]).toMatchObject({ outcome: "finished", exitCode: 0, signal: null });
      expect(bad.results[0]!.output.trim()).toBe("-1");
    });

    it.concurrent("and says where the code cannot be compiled", async () => {
      const report = await runCode(language, compileError.code);
      expect(report.results).toEqual([]);
      expect(report.compileError).toMatch(compileError.says);
      expect(report.compileError).not.toMatch(/\/work\/|\[(error|warning)\]/);
    });

    it.concurrent("and tells about a crash, without running the other inputs", async () => {
      const { results } = await runCode(language, crash.code, ["", ""]);
      expect(results).toHaveLength(1);
      expect(results[0]!.outcome).toBe("crashed");
      expect(results[0]!.exitCode).not.toBe(0);
      expect(results[0]!.errors).toMatch(crash.says);
      if (language === "c") expect(results[0]!.signal).toBe("SIGSEGV");
    });

    it.concurrent("and stops an endless loop at the time limit", async () => {
      const { results, cpuMs } = await runCode(language, endless, ["", ""]);
      // Only one result, so the second input never ran.
      expect(results.map(({ outcome }) => outcome)).toEqual(["time_limit"]);
      // The time of the program alone proves the limit, which is 1,000 here. It does not hold the start of the machine.
      // On a computer that is busy with other things, the time on the clock can run out first.
      expect(results[0]!.cpuMs).toBeGreaterThan(300);
      expect(results[0]!.cpuMs).toBeLessThan(1_500);
      // The whole job: the program, the compiler and the start of the machine.
      expect(cpuMs).toBeGreaterThanOrEqual(results[0]!.cpuMs);
      expect(cpuMs - startCpuMs).toBeLessThan(4_000);
    });

    it.concurrent("and stops a program that takes too much memory", async () => {
      const { results } = await runCode(language, hungry, ["", ""], { cpuMs: 5_000 });
      expect(results.map(({ outcome }) => outcome)).toEqual(["memory_limit"]);
    });

    it.concurrent("and stops a program that prints too much", async () => {
      const { results } = await runCode(language, loud, ["", ""], { cpuMs: 5_000 });
      expect(results.map(({ outcome }) => outcome)).toEqual(["output_limit"]);
      expect(results[0]!.output).toHaveLength(testLimits.outputBytes);
    });
  });

  describe(`${name} runs a function`, () => {
    const call = (code: string, inputs: string[]) => run({ kind: "function", name: "clamp", code }, inputs);

    it.concurrent("with the arguments of each test and gives back its result as JSON", async () => {
      const { results } = await call(
        `function clamp(value, { min, max }) { console.log("note"); return [Math.min(Math.max(value, min), max)]; }`,
        [`[5, { "min": 1, "max": 3 }]`, `[-1, { "min": 0, "max": 3 }]`],
      );
      expect(results.map(({ output }) => output)).toEqual(["[3]\n", "[0]\n"]);
      expect(results[0]!.errors).toContain("note");
    });

    it.concurrent("also when it is async, and tells when it throws or is missing", async () => {
      const [later, broken, missing] = await Promise.all([
        call("const clamp = async (value) => value * 2;", ["[21]"]),
        call(`function clamp() { throw new Error("stop"); }`, ["[]"]),
        call("function other() {}", ["[]"]),
      ]);
      expect(later.results[0]!.output).toBe("42\n");
      expect(broken.results[0]).toMatchObject({ outcome: "crashed", errors: "Error: stop\n    at clamp (solution.js:1:26)\n" });
      expect(missing.results[0]!.errors).toContain("clamp is not defined");
    });
  });

  describe(`${name} runs a query`, () => {
    const setup = "create table city (name text, people integer); insert into city values ('Dhaka', 10), ('Sylhet', null);";
    const query = (code: string, inputs = [setup], limits: Partial<RunLimits> = {}) => run({ kind: "sql", code }, inputs, limits);

    it.concurrent("on the tables of each test", async () => {
      const { results } = await query("with big as (select * from city) select name, people as n from big order by name;", [
        setup,
        `${setup} insert into city values ('Bogura', 1.5);`,
      ]);
      expect(results.map(({ output }) => output.trim().split("\n"))).toEqual([
        [`["name", "n"]`, `["Dhaka", 10]`, `["Sylhet", null]`],
        [`["name", "n"]`, `["Bogura", 1.5]`, `["Dhaka", 10]`, `["Sylhet", null]`],
      ]);
    });

    it.concurrent("and explains a mistake", async () => {
      const [column, grammar, nothing] = await Promise.all([query("select age from city"), query("selec 1"), query("")]);
      expect(column.results[0]).toMatchObject({ outcome: "crashed", errors: "SQL error: no such column: age\n" });
      expect(grammar.results[0]!.errors).toContain("syntax error");
      expect(nothing.results[0]!.errors).toContain("Write a query that returns rows");
    });

    it.concurrent.each([
      ["changes rows", "update city set people = 1 returning *"],
      ["deletes rows", "delete from city"],
      ["creates a table", "create table mine (a)"],
      ["opens a file", "attach database '/work/home/x' as other"],
      ["changes a setting", "pragma query_only = off"],
      ["reads a setting", "select * from pragma_table_info('city')"],
      ["loads a library", "select load_extension('/lib/x86_64-linux-gnu/libc.so.6')"],
      ["writes a file", "vacuum into '/work/home/x'"],
    ])("but refuses one that %s", async (_what, code) => {
      const { results } = await query(code);
      expect(results[0]).toMatchObject({ outcome: "crashed", output: "" });
      expect(results[0]!.errors).toMatch(/Only reading is allowed here|Write a query that returns rows/);
    });

    it.concurrent("but refuses a second statement, an endless one and a huge one", async () => {
      const endless = "with recursive n(i) as (select 1 union all select i + 1 from n) select count(*) from n";
      const huge = "with recursive n(i) as (select 1 union all select i + 1 from n) select hex(randomblob(9000000)) from n";
      const [second, forever, big] = await Promise.all([
        query("select 1; delete from city"),
        query(endless),
        query(huge, [setup], { cpuMs: 5_000 }),
      ]);
      expect(second.results[0]!.errors).toContain("one statement at a time");
      expect(forever.results[0]!.outcome).toBe("time_limit");
      expect(big.results[0]!.outcome).toBe("output_limit");
    });
  });

  it.concurrent(`${name} gives back text of any kind as it is`, async () => {
    const text = `বাংলা "quotes" \\ \t \u2028 end`;
    const [echo, bytes] = await Promise.all([
      runCode("python", "import sys\nsys.stdout.write(sys.stdin.read())", [text, "", "\r\n"]),
      runCode("python", "import sys\nsys.stdout.buffer.write(b'a\\x00\\xff\\n{}')"),
    ]);
    expect(echo.results.map(({ output }) => output)).toEqual([text, "", "\r\n"]);
    expect(bytes.results[0]!.output).toBe("a\0\ufffd\n{}");
  });

  it.concurrent(`${name} stops when all runs together take too long`, async () => {
    const busy = "import time\nwhile time.process_time() < 0.6: pass";
    const { results } = await runCode("python", busy, Array<string>(10).fill(""), { totalCpuMs: 1_500 });
    expect(results.map(({ outcome }) => outcome)).toEqual(["finished", "finished", "time_limit"]);
  });

  describeAttacks(name, { run, runCode });
}
