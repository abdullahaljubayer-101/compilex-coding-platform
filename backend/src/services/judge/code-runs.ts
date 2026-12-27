import { setTimeout as wait } from "node:timers/promises";
import type { JobEvent, RunCode, RunResult } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { Payer } from "../../policies/run-budgets.ts";
import { limitsFor, longestJobCpuMs } from "../../policies/run-limits.ts";
import { RunnerUnavailable, type CodeRunner, type Program, type RunJob, type RunReport } from "../../ports/code-runner.ts";
import type { Limiter } from "../limiter.ts";
import type { JobEnd, Quota, Runner } from "./quota.ts";

/** The only way to the code runner. Every job passes the limits here, whatever it is for. */
export interface CodeRunService {
  /** Any program, for the compiler page. */
  run(runner: Runner, code: RunCode): AsyncIterable<JobEvent<RunResult>>;

  /** Counts a request, also when it is then answered with a saved result. */
  countRequest(runner: Runner): Promise<void>;

  /** Runs a job and tells how it goes. Throws when a limit is reached or when there is no machine. */
  start<Result>(runner: Runner, job: RunJob, read: (report: RunReport) => Promise<Result> | Result): AsyncIterable<JobEvent<Result>>;

  runsLeftToday(runner: Runner): Promise<number>;
}

interface Parts {
  codeRunner: CodeRunner;
  quota: Quota;
  limiter: Limiter;
  waitForMachineMs: number | undefined;
}

export function createCodeRunService({ codeRunner, quota, limiter, waitForMachineMs = 15_000 }: Parts): CodeRunService {
  const countRequest = ({ user }: Runner) => limiter.take(limits.runsPerUser, user.id);

  async function* start<Result>(
    runner: Runner,
    job: RunJob,
    read: (report: RunReport) => Promise<Result> | Result,
  ): AsyncGenerator<JobEvent<Result>> {
    let giveUpAt = performance.now() + waitForMachineMs;
    let isSecondTry = false;

    for (;;) {
      const place = await quota.enter(runner);
      let problem = "busyFor" in place ? busy(place.busyFor) : null;

      if ("id" in place) {
        // What counts if this ends in a way that nobody thought of, or if the visitor leaves before it begins.
        let end: JobEnd = { kind: "never_started" };
        try {
          yield { event: "running" };
          end = { kind: "failed", cpuMs: longestJobCpuMs };
          const report = await codeRunner.run(job);
          end = { kind: "finished", cpuMs: report.cpuMs };
          const result = await read(report);
          await quota.leave(place.id, end);
          yield { event: "done", result, isSaved: false, runsLeftToday: await quota.runsLeftToday(runner) };
          return;
        } catch (error) {
          if (!(error instanceof RunnerUnavailable)) throw error;
          // Every machine takes some time, so "0" means that nobody has measured it.
          end = error.hadMachine ? { kind: "failed", cpuMs: error.cpuMs || longestJobCpuMs } : { kind: "never_started" };
          problem = explain(error);
          if (error.reason === "no_start" && !isSecondTry) problem = null;
        } finally {
          // The second time, the place is gone already and nothing is counted again.
          await quota.leave(place.id, end);
        }
        if (problem === null) {
          // One more machine, but only through the same door: it needs a place, and all limits count both of them.
          isSecondTry = true;
          giveUpAt = performance.now() + waitForMachineMs;
          continue;
        }
      }

      if (problem?.code !== "judge_busy" || performance.now() >= giveUpAt) throw problem ?? new Error("There must be a reason");
      yield { event: "waiting" };
      await wait(Math.min(1_000, waitForMachineMs));
    }
  }

  return {
    countRequest,
    start,

    async *run(runner, { language, code, input = "" }) {
      await countRequest(runner);
      const program: Program = { kind: "program", language, code };
      yield* start(runner, { program, inputs: [input], limits: limitsFor(program) }, describeRun);
    },

    runsLeftToday: (runner) => quota.runsLeftToday(runner),
  };
}

function describeRun({ compileError, results: [run], cpuMs }: RunReport): RunResult {
  if (compileError !== null || !run) {
    const nothing = { output: "", errors: "", exitCode: null, signal: null, memoryMb: null };
    return { ...nothing, outcome: "compile_error", compileMessage: compileError ?? "", cpuMs };
  }
  const { outcome, ...rest } = run;
  return { ...rest, outcome: outcome === "crashed" ? "runtime_error" : outcome, compileMessage: null };
}

function busy(payer: Payer): AppError {
  const reason =
    payer === "each"
      ? "Your last run has not finished yet."
      : payer === "address"
        ? "Many people in your network run code right now."
        : "Many people run code right now.";
  return new AppError("judge_busy", `${reason} Please try again in a moment.`, { retryAfterSeconds: 10 });
}

function explain(cause: RunnerUnavailable): AppError {
  if (cause.reason === "busy") return busy("everyone");
  if (cause.reason === "used_up") {
    const message = "The free computing time of this site is used up. It comes back within 30 days.";
    return new AppError("judge_used_up", message, { cause });
  }
  return new AppError("judge_unavailable", "We cannot run code right now. Your code is not lost. Please try again later.", {
    cause,
  });
}
