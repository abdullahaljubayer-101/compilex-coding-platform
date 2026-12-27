import { randomUUID } from "node:crypto";
import { APIError, Sandbox } from "@vercel/sandbox";
import { machineStartCpuMs } from "../../policies/run-limits.ts";
import { RunnerUnavailable, type CodeRunner } from "../../ports/code-runner.ts";
import { talk } from "./talk.ts";

/** A snapshot works only in the region where it was made. So the script that makes it uses this one too. */
export const sandboxRegion = "iad1";

/** Vercel ends the machine after this time, also when the API stopped in the middle of the job. */
const longestLifeMs = 60_000;

/**
 * From the first call until the runner script says "ready". A whole small run took 4.5 to 6.9 seconds in a real
 * sandbox, and one of 87 machines never got ready. Waiting for such a one makes no sense.
 */
export const longestStartMs = 15_000;

export interface SandboxOptions {
  snapshotId: string;
  /** Only the tests change it, because nobody wants to wait there. */
  startLimitMs?: number;
  /** Only the tests bring their own, to play the part of Vercel. */
  fetch?: typeof fetch;
}

/** Runs each job in a new virtual machine of Vercel. It starts from the snapshot of `scripts/judge-snapshot.ts`. */
export function createSandboxCodeRunner({ snapshotId, startLimitMs = longestStartMs, fetch }: SandboxOptions): CodeRunner {
  return {
    async run(job) {
      const start = new AbortController();
      const startTimer = setTimeout(() => start.abort(), startLimitMs);
      const signal = AbortSignal.any([start.signal, AbortSignal.timeout(longestLifeMs)]);
      // Our own name, so a machine can be found and stopped even when the answer to its creation never came.
      const name = `judge-${randomUUID()}`;
      let sandbox: Sandbox | undefined;

      try {
        sandbox = await Sandbox.create({
          name,
          source: { type: "snapshot" as const, snapshotId },
          networkPolicy: "deny-all" as const,
          // Otherwise Vercel would save the files of each machine when it stops.
          persistent: false,
          resources: { vcpus: 1 },
          region: sandboxRegion,
          timeout: longestLifeMs,
          tags: { part: "judge" },
          signal,
          fetch,
        });
        const runner = await sandbox.runCommand({
          cmd: "python3",
          args: ["-I", "/opt/judge/runner"],
          sudo: true,
          stdin: true,
          detached: true,
          signal,
        });
        const machine = {
          write: (text: string) => runner.writeStdin(text, { abortSignal: signal }),
          output: withoutErrors(runner.logs({ signal })),
        };
        const report = await talk(machine, job, () => clearTimeout(startTimer));
        await destroy(sandbox);
        // Vercel also counts the start of the machine, and its number decides how much free time is left.
        const withStart = report.cpuMs + machineStartCpuMs;
        return { ...report, cpuMs: sandbox.activeCpuUsageMs ? Math.max(report.cpuMs, sandbox.activeCpuUsageMs) : withStart };
      } catch (error) {
        // Without an answer from Vercel, there may still be a machine. With a clear "no", there is none.
        if (!sandbox && !start.signal.aborted) throw whyNoMachine(error);
        sandbox ??= await Sandbox.get({ name, resume: false, fetch, signal: AbortSignal.timeout(5_000) }).catch(() => undefined);
        if (sandbox) await destroy(sandbox);
        const options = { cause: error, cpuMs: sandbox?.activeCpuUsageMs };
        if (start.signal.aborted) throw new RunnerUnavailable("no_start", "The sandbox was not ready in time", options);
        if (error instanceof RunnerUnavailable) throw new RunnerUnavailable(error.reason, error.message, options);
        throw new RunnerUnavailable("broken", "The sandbox stopped working", options);
      } finally {
        clearTimeout(startTimer);
      }
    },
  };
}

/** If this fails too, the machine ends by itself after a minute, without a network and with nothing secret in it. */
async function destroy(sandbox: Sandbox): Promise<void> {
  const soon = () => ({ signal: AbortSignal.timeout(10_000) });
  await sandbox.stop(soon()).catch(() => undefined);
  await sandbox.delete(soon()).catch(() => undefined);
}

/** What the runner script prints. Its own errors could only confuse the report. */
async function* withoutErrors(logs: AsyncIterable<{ stream: "stdout" | "stderr"; data: string }>) {
  for await (const { stream, data } of logs) if (stream === "stdout") yield data;
}

function whyNoMachine(cause: unknown): RunnerUnavailable {
  const options = { cause, hadMachine: false };
  const status = cause instanceof APIError ? cause.response.status : undefined;
  // On the free plan, Vercel starts no new machines when the free amount is gone, and charges nothing.
  if (status === 402) return new RunnerUnavailable("used_up", "The free amount of Vercel Sandbox is used up", options);
  if (status === 429) return new RunnerUnavailable("busy", "Vercel starts no more sandboxes right now", options);
  return new RunnerUnavailable("broken", "Vercel could not start a sandbox", options);
}
