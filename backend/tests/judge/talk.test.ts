import { expect, it } from "vitest";
import { runnerVersion, talk, type Machine } from "../../src/adapters/runner/talk.ts";
import type { RunJob } from "../../src/ports/code-runner.ts";
import { testLimits } from "./code-runner.contract.ts";

const job: RunJob = {
  program: { kind: "program", language: "c", code: "int main(void) {}" },
  inputs: ["first hidden input", "second hidden input"],
  limits: testLimits,
};
const ready = { event: "ready", version: runnerVersion };
const compiled = { event: "compiled", message: null, cpuMs: 5 };
const result = { outcome: "finished", output: "1", errors: "", exitCode: 0, signal: null, cpuMs: 1, memoryMb: null };
const done = { event: "done", results: [result, result], cpuMs: 9 };

/** A machine that says these lines, and remembers what it had been told before each of them. */
function machineThatSays(...messages: (object | string)[]) {
  const written: string[] = [];
  const knownBefore: string[] = [];
  const machine: Machine = {
    write: (text) => Promise.resolve(void written.push(text)),
    output: (async function* () {
      for (const message of messages) {
        await Promise.resolve();
        knownBefore.push(written.join(""));
        const text = typeof message === "string" ? message : `${JSON.stringify(message)}\n`;
        // Lines arrive in pieces of any size.
        for (let start = 0; start < text.length; start += 7) yield text.slice(start, start + 7);
      }
    })(),
  };
  return { machine, knownBefore, written };
}

it("sends the hidden inputs only after the code was compiled", async () => {
  const { machine, knownBefore, written } = machineThatSays(ready, compiled, done);
  expect(await talk(machine, job)).toEqual({ compileError: null, results: [result, result], cpuMs: 9 });
  expect(knownBefore[1]).toContain("int main");
  expect(knownBefore[1]).not.toContain("hidden");
  expect(written.at(-1)).toContain("second hidden input");
});

it("sends no inputs at all when the code cannot be compiled", async () => {
  const { machine, written } = machineThatSays(ready, { ...compiled, message: "error: missing ;" });
  expect(await talk(machine, job)).toEqual({ compileError: "error: missing ;", results: [], cpuMs: 5 });
  expect(written.join("")).not.toContain("hidden");
});

it.each([
  ["an old script", [{ ...ready, version: runnerVersion - 1 }, compiled, done]],
  ["a script that stops early", [ready, compiled]],
  ["a machine that says nothing", []],
  ["words that are no report", [ready, compiled, "all tests passed\n"]],
  ["a report with more results than inputs", [ready, compiled, { ...done, results: [result, result, result] }]],
  ["a report without results", [ready, compiled, { ...done, results: [] }]],
  ["a report with an invented outcome", [ready, compiled, { ...done, results: [{ ...result, outcome: "accepted" }] }]],
])("makes nothing up when it meets %s", async (_what, messages) => {
  await expect(talk(machineThatSays(...messages).machine, job)).rejects.toMatchObject({
    name: "RunnerUnavailable",
    reason: "broken",
  });
});
