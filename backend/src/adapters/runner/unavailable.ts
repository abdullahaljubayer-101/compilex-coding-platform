import { RunnerUnavailable, type CodeRunner } from "../../ports/code-runner.ts";

/** For a live site without a prepared machine. It never runs anything and never makes up a result. */
export function createUnavailableCodeRunner(): CodeRunner {
  return {
    run: () => Promise.reject(new RunnerUnavailable("broken", "JUDGE_SNAPSHOT_ID is not set", { hadMachine: false })),
  };
}
