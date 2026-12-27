import { execFile, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { RunnerUnavailable, type CodeRunner } from "../../ports/code-runner.ts";
import { talk } from "./talk.ts";

export const judgeFolder = join(import.meta.dirname, "../../../judge");

/** The most that one job may take, for the case that the runner script itself hangs. */
const longestJobMs = 60_000;

/** What the runner script needs to give its own rights away. The program of a visitor gets none of them. */
const rights = ["SETUID", "SETGID", "KILL", "SYS_ADMIN", "CHOWN", "DAC_OVERRIDE", "FOWNER"];

const limits = ["--cpus", "1", "--memory", "1g", "--memory-swap", "1g", "--pids-limit", "256"];

const closedContainer = [
  ...["--network", "none"],
  ...["--cap-drop", "ALL", ...rights.flatMap((right) => ["--cap-add", right])],
  ...["--tmpfs", "/work:exec,size=64m,nr_inodes=4096,mode=755"],
  ...limits,
];

/** Almost as open as a sandbox before the runner script closes it. The tests use it to check the script alone. */
export const openContainer = ["--privileged", ...limits];

/**
 * Runs code in a closed container on this computer, for development and tests. Each job gets a new one.
 * The live site never uses it: there, every job gets a machine of its own.
 */
export function createDockerCodeRunner(
  environment: { NODE_ENV: string; VERCEL?: string | undefined },
  options = closedContainer,
): CodeRunner {
  if (environment.NODE_ENV === "production" || environment.VERCEL !== undefined) {
    throw new Error("The runner for development must not run on a live site");
  }
  const image = judgeImage();

  return {
    async run(job) {
      const name = `compilex-judge-${randomUUID()}`;
      const container = spawn("docker", ["run", "--name", name, ...always, ...options, image], {
        stdio: ["pipe", "pipe", "ignore"],
      });
      const failed = new Promise<never>((_resolve, reject) => {
        const give = (error?: Error) =>
          reject(new RunnerUnavailable("broken", "Docker could not start the judge", { cause: error }));
        container.once("error", give);
        container.stdin.once("error", give);
      });
      // Only one of the two below is waited for in the end.
      failed.catch(() => undefined);
      const timer = setTimeout(() => container.kill("SIGKILL"), longestJobMs);
      try {
        container.stdout.setEncoding("utf8");
        const machine = {
          output: container.stdout as AsyncIterable<string>,
          write: (text: string) => new Promise<void>((resolve) => container.stdin.write(text, () => resolve())),
        };
        return await Promise.race([talk(machine, job), failed]);
      } finally {
        clearTimeout(timer);
        // Also when something went wrong. `--rm` alone would keep a container that hangs.
        await promisify(execFile)("docker", ["rm", "--force", name]).catch(() => undefined);
      }
    },
  };
}

const always = ["--rm", "--interactive", "--pull", "never", "--log-driver", "none"];

/** The name follows from the files of the judge, so a changed file never runs in an old image. */
export function judgeImage(): string {
  const hash = createHash("sha256");
  const files = readdirSync(judgeFolder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.parentPath.includes("__pycache__"))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted();
  for (const file of files) hash.update(file.slice(judgeFolder.length)).update("\0").update(readFileSync(file));
  return `compilex-judge:${hash.digest("hex").slice(0, 16)}`;
}
