/**
 * Makes the snapshot that every sandbox of the live judge starts from, and prints its id.
 * It talks to Vercel, so only the person who deploys can run it. docs/HANDOVER.md has the steps.
 *
 *   npm run judge:snapshot --workspace backend
 *   npm run judge:snapshot --workspace backend -- --delete snap_abc
 */
import { parseArgs } from "node:util";
import { Sandbox, Snapshot } from "@vercel/sandbox";
import { readJudgeFiles } from "../src/adapters/runner/judge-files.ts";
import { createSandboxCodeRunner, sandboxRegion } from "../src/adapters/runner/vercel-sandbox.ts";
import { limitsFor } from "../src/policies/run-limits.ts";
import type { Program } from "../src/ports/code-runner.ts";

const { values } = parseArgs({ options: { delete: { type: "string" } } });

if (values.delete) {
  await (await Snapshot.get({ snapshotId: values.delete })).delete();
  console.log(`${values.delete} is deleted.`);
} else {
  const snapshotId = await makeSnapshot();
  await measure(snapshotId);
  await listOthers(snapshotId);
  console.log(`\nNow test it with every language and every attack:\n\n  JUDGE_SNAPSHOT_ID=${snapshotId} npm run test:sandbox --workspace backend\n`);
}

async function makeSnapshot(): Promise<string> {
  console.log("Making a sandbox. This takes a few minutes.");
  const sandbox = await Sandbox.create({
    image: "vercel/sandbox/ubuntu",
    persistent: false,
    region: sandboxRegion,
    resources: { vcpus: 2 },
    timeout: 20 * 60_000,
    tags: { part: "judge-setup" },
  });
  try {
    const run = async (cmd: string, ...args: string[]) => {
      const { exitCode } = await sandbox.runCommand({ cmd, args, sudo: true, stdout: process.stdout, stderr: process.stderr });
      if (exitCode !== 0) throw new Error(`"${cmd} ${args.join(" ")}" ended with code ${exitCode}`);
    };
    const folder = "/tmp/judge";
    await sandbox.writeFiles(readJudgeFiles().map(({ path, content }) => ({ path: `${folder}/${path}`, content })));
    await run("sh", `${folder}/install.sh`);
    await run("cp", "-r", `${folder}/runner`, "/opt/judge/runner");
    await run("chown", "-R", "root:root", "/opt/judge");
    await run("chmod", "-R", "a+rX,go-w", "/opt/judge");
    await run("rm", "-rf", folder);

    // It never expires, because a site that nobody visits for a month must still work afterwards.
    const { snapshotId, sizeBytes } = await sandbox.snapshot({ expiration: 0 });
    console.log(`\nJUDGE_SNAPSHOT_ID=${snapshotId}\n${(sizeBytes / 1024 ** 3).toFixed(1)} GB of the 15 GB that are free.`);
    return snapshotId;
  } finally {
    await sandbox.delete().catch(() => undefined);
  }
}

/** Vercel gives no number for the start time, so this measures what a visitor waits for. */
async function measure(snapshotId: string): Promise<void> {
  const runner = createSandboxCodeRunner({ snapshotId });
  const program: Program = { kind: "program", language: "c", code: "int main(void) { return 0; }" };
  for (let count = 1; count <= 3; count++) {
    const start = performance.now();
    const { cpuMs, results } = await runner.run({ program, inputs: [""], limits: limitsFor(program) });
    if (results[0]?.outcome !== "finished") throw new Error("The small test program did not work in the new snapshot");
    const seconds = ((performance.now() - start) / 1000).toFixed(1);
    console.log(`Test run ${count}: ${seconds} s from start to end, ${Math.round(cpuMs)} ms of processor time.`);
  }
}

async function listOthers(snapshotId: string): Promise<void> {
  for await (const { id, status, createdAt } of await Snapshot.list()) {
    if (id === snapshotId || status !== "created") continue;
    console.log(`An older snapshot is there too: ${id} from ${new Date(createdAt).toISOString()}. Delete it when the site uses the new one.`);
  }
}
