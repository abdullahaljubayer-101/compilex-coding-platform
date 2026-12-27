import { setTimeout as wait } from "node:timers/promises";
import { Sandbox } from "@vercel/sandbox";
import { afterAll, expect, it } from "vitest";
import { createSandboxCodeRunner } from "../../src/adapters/runner/vercel-sandbox.ts";
import { machineStartCpuMs } from "../../src/policies/run-limits.ts";
import { RunnerUnavailable, type CodeRunner, type RunJob } from "../../src/ports/code-runner.ts";
import { contractHelpers, describeCodeRunner } from "../judge/code-runner.contract.ts";

const snapshotId = process.env["JUDGE_SNAPSHOT_ID"];
if (!snapshotId) throw new Error("Set JUDGE_SNAPSHOT_ID. `npm run judge:snapshot --workspace backend` makes one.");

const secondsBetweenStarts = 3.2;
const atOnce = 5;

let machines = 0;
let notReady = 0;
let cpuMs = 0;

/**
 * Vercel starts 20 new machines a minute and runs 10 at once. The site itself needs some of them too.
 * Like the site, it tries once more when a machine does not get ready.
 */
function atTheirPace(runner: CodeRunner): CodeRunner {
  let nextStart = performance.now();
  let open = 0;
  return {
    async run(job) {
      return runOnce(job).catch((error: unknown) => {
        if (!(error instanceof RunnerUnavailable) || error.reason !== "no_start") throw error;
        notReady += 1;
        cpuMs += error.cpuMs ?? 0;
        return runOnce(job);
      });
    },
  };

  async function runOnce(job: RunJob) {
    const start = (nextStart = Math.max(nextStart, performance.now()) + secondsBetweenStarts * 1000);
    await wait(start - performance.now());
    while (open >= atOnce) await wait(100);
    open += 1;
    machines += 1;
    try {
      const report = await runner.run(job);
      cpuMs += report.cpuMs;
      return report;
    } finally {
      open -= 1;
    }
  }
}

const runner = atTheirPace(createSandboxCodeRunner({ snapshotId }));
describeCodeRunner("the sandbox", runner, { startCpuMs: machineStartCpuMs });

it("shows nothing of Vercel to a program", async () => {
  const look = [
    "import glob, os, urllib.request",
    "print(sorted(os.environ))",
    "print([path for path in glob.glob('/vercel/**', recursive=True) if os.access(path, os.R_OK) and os.path.isfile(path)])",
    "try: print(urllib.request.urlopen('http://169.254.169.254/', timeout=1).status)",
    "except Exception as error: print(type(error).__name__)",
  ].join("\n");
  const { results } = await contractHelpers(runner).runCode("python", look);
  const [names, files, network] = results[0]!.output.trim().split("\n");
  expect(names).not.toMatch(/VERCEL|TOKEN|SECRET|KEY/i);
  expect([files, network]).toEqual(["[]", "URLError"]);
});

it("leaves no sandbox behind", { timeout: 60_000 }, async () => {
  const running = async () => {
    const list = await Sandbox.list({ tags: { part: "judge" } });
    let count = 0;
    for await (const { status } of list) if (status === "running" || status === "pending") count += 1;
    return count;
  };
  await expect.poll(running, { timeout: 30_000, interval: 2_000 }).toBe(0);
});

afterAll(() => {
  console.log(`Used ${machines} of 5,000 sandboxes and ${Math.round(cpuMs / 1000)} of 18,000 seconds of processor time.`);
  console.log(`${notReady} of them did not get ready and were replaced by another one.`);
});
