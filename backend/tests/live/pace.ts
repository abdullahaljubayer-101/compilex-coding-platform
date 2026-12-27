import { setTimeout as wait } from "node:timers/promises";
import { RunnerUnavailable, type CodeRunner, type RunJob } from "../../src/ports/code-runner.ts";
import { createSandboxCodeRunner } from "../../src/adapters/runner/vercel-sandbox.ts";

const secondsBetweenStarts = 3.2;
const atOnce = 5;

/**
 * The real sandbox for tests. Vercel starts 20 new machines a minute and runs 10 at once, and the site itself needs
 * some of them too. Like the site, it tries once more when a machine does not get ready.
 */
export function createPacedSandbox() {
  const snapshotId = process.env["JUDGE_SNAPSHOT_ID"];
  if (!snapshotId) throw new Error("Set JUDGE_SNAPSHOT_ID. `npm run judge:snapshot --workspace backend` makes one.");
  const sandbox = createSandboxCodeRunner({ snapshotId });

  let machines = 0;
  let notReady = 0;
  let cpuMs = 0;
  let nextStart = performance.now();
  let open = 0;

  async function runOnce(job: RunJob) {
    const start = (nextStart = Math.max(nextStart, performance.now()) + secondsBetweenStarts * 1000);
    await wait(start - performance.now());
    while (open >= atOnce) await wait(100);
    open += 1;
    machines += 1;
    try {
      const report = await sandbox.run(job);
      cpuMs += report.cpuMs;
      return report;
    } finally {
      open -= 1;
    }
  }

  const runner: CodeRunner = {
    run: (job) =>
      runOnce(job).catch((error: unknown) => {
        if (!(error instanceof RunnerUnavailable) || error.reason !== "no_start") throw error;
        notReady += 1;
        cpuMs += error.cpuMs ?? 0;
        return runOnce(job);
      }),
  };
  return {
    runner,
    tellUsage: () => {
      console.log(`Used ${machines} of 5,000 sandboxes and ${Math.round(cpuMs / 1000)} of 18,000 seconds of processor time.`);
      console.log(`${notReady} of them did not get ready and were replaced by another one.`);
    },
  };
}
