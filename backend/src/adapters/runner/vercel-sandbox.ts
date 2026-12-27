import { APIError, Sandbox } from "@vercel/sandbox";
import { machineStartCpuMs } from "../../policies/run-limits.ts";
import { RunnerUnavailable, type CodeRunner } from "../../ports/code-runner.ts";
import { talk } from "./talk.ts";

/** A snapshot works only in the region where it was made. So the script that makes it uses this one too. */
export const sandboxRegion = "iad1";

/** Vercel ends the machine after this time, also when the API stopped in the middle of the job. */
const longestLifeMs = 60_000;

export interface SandboxOptions {
  snapshotId: string;
  /** Only the tests bring their own, to play the part of Vercel. */
  fetch?: typeof fetch;
}

/** Runs each job in a new virtual machine of Vercel. It starts from the snapshot of `scripts/judge-snapshot.ts`. */
export function createSandboxCodeRunner({ snapshotId, fetch }: SandboxOptions): CodeRunner {
  return {
    async run(job) {
      const signal = AbortSignal.timeout(longestLifeMs);
      const options = {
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
      };
      const sandbox = await Sandbox.create(options).catch((error: unknown) => {
        throw whyNoMachine(error);
      });

      try {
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
        const report = await talk(machine, job);
        await destroy(sandbox);
        // Vercel also counts the start of the machine, and its number decides how much free time is left.
        const withStart = report.cpuMs + machineStartCpuMs;
        return { ...report, cpuMs: sandbox.activeCpuUsageMs ? Math.max(report.cpuMs, sandbox.activeCpuUsageMs) : withStart };
      } catch (error) {
        await destroy(sandbox);
        if (error instanceof RunnerUnavailable) throw error;
        throw new RunnerUnavailable("broken", "The sandbox stopped working", { cause: error });
      }
    },
  };
}

/** If this fails too, the machine ends by itself after a minute, without a network and with nothing secret in it. */
async function destroy(sandbox: Sandbox): Promise<void> {
  await sandbox.stop().catch(() => undefined);
  await sandbox.delete().catch(() => undefined);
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
