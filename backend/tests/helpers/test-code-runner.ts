import type { CodeRunner, ProgramResult, RunJob, RunReport } from "../../src/ports/code-runner.ts";

/** A runner that runs nothing. A test says what it answers, and sees every job that reached it. */
export function createTestCodeRunner() {
  const jobs: RunJob[] = [];
  type AnswerTo = (job: RunJob) => RunReport | Promise<RunReport>;
  let answer: AnswerTo = (job) => reportOf(job.inputs.map(() => ({ output: "Hello" })));
  const codeRunner: CodeRunner = {
    async run(job) {
      jobs.push(job);
      return answer(job);
    },
  };
  return {
    codeRunner,
    jobs,
    answerWith: (next: AnswerTo) => {
      answer = next;
    },
  };
}

export const reportOf = (runs: Partial<ProgramResult>[], cpuMs = 120): RunReport => ({
  compileError: null,
  cpuMs,
  results: runs.map((run) => ({
    ...{ outcome: "finished", output: "", errors: "", exitCode: 0, signal: null, cpuMs: 12, memoryMb: 8 },
    ...run,
  })),
});
