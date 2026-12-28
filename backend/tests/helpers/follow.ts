import { execFile, spawn } from "node:child_process";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import type { Commands, Tutorial } from "../../content/tutorials/tutorial.ts";

/**
 * With `FOLLOW_FOR_REAL=1`, everything happens exactly as a reader does it, with a real `npm install` and a real
 * database in Docker. Without it, packages come from this repo and the replacements below are used.
 */
export const forReal = process.env["FOLLOW_FOR_REAL"] === "1";

/** A line that begins with the key is replaced by the value. */
type Replacements = Record<string, string>;

interface Options {
  /** The usual port of the tutorial, and the one that takes its place, so that nothing on the computer of the tester is in the way. */
  ports?: { usual: number; own: number };
  env?: Record<string, string>;
  instead?: Replacements;
  /** Like `instead`, but also for real, because these lines reach somebody else. */
  always?: Replacements;
}

interface Running {
  pid: number;
  /** What it prints when it is ready. */
  prints: string;
  output: string;
}

/** Does all steps of a tutorial in their order: writes the files, runs the commands and compares what they print. */
export class Follower {
  readonly #running: Running[] = [];
  readonly #root: string;
  readonly #options: Options;
  /** Where the terminal of the reader is. Files belong to it too. */
  folder: string;

  private constructor(root: string, options: Options) {
    [this.#root, this.#options] = [root, options];
    this.folder = join(root, "work");
  }

  static async start(options: Options = {}): Promise<Follower> {
    const follower = new Follower(await mkdtemp(join(tmpdir(), "compilex-tutorial-")), options);
    await mkdir(follower.folder);
    const npm = join(follower.#root, "bin", "npm");
    await mkdir(dirname(npm));
    const install = `${JSON.stringify(process.execPath)} ${JSON.stringify(join(import.meta.dirname, "install.ts"))}`;
    if (!forReal) {
      await writeFile(npm, `#!/bin/bash\nif [ "$1" = install ] || [ "$1" = ci ]; then exec ${install} "$@"; fi\nexport PATH="\${PATH#*:}"\nexec npm "$@"\n`);
      await chmod(npm, 0o755);
    }
    return follower;
  }

  async follow({ sections }: Tutorial, onStep: (section: string) => void | Promise<void> = () => {}): Promise<void> {
    for (const { title, content } of sections) {
      for (const step of content) {
        if (typeof step === "string" || "pictures" in step) continue;
        if ("file" in step) await this.write(step.file, step.code);
        else if (step.language === "shell") await this.run(step);
      }
      await onStep(title);
    }
  }

  async write(file: string, code: string): Promise<void> {
    const path = join(this.folder, file);
    await mkdir(dirname(path), { recursive: true });
    // A program that watches its files starts again after this.
    if (file.endsWith(".js")) for (const program of this.#running) program.output = "";
    await writeFile(path, `${code}\n`);
  }

  async run({ code: written, prints: expected, keepsRunning }: Pick<Commands, "code" | "prints" | "keepsRunning">): Promise<string> {
    await this.#ready();
    const { ports } = this.#options;
    const withPort = (text: string) => (ports ? text.replaceAll(`localhost:${ports.usual}`, `localhost:${ports.own}`) : text);
    const code = withPort(written);
    const prints = expected === undefined ? undefined : withPort(expected);
    const lines = code.split("\n").map((line) => this.#replaced(line)).join("\n");
    const place = join(this.#root, "place");
    const script = keepsRunning ? lines : `set -e\ntrap 'pwd > "${place}"' EXIT\n${lines}`;
    const env = { ...process.env, ...this.#options.env, ...(ports && { PORT: String(ports.own) }), PATH: `${join(this.#root, "bin")}:${dirname(process.execPath)}:${process.env["PATH"]}` };
    // They belong to the test runner and would change what a program of the reader does.
    for (const name of ["NODE_ENV", "VITEST", "TEST", "VITE_USER_NODE_ENV", "NODE_OPTIONS", "FORCE_COLOR", "CI", "GITHUB_ACTIONS"]) delete (env as Record<string, unknown>)[name];
    if (keepsRunning) return this.#keepRunning(script, env, prints ?? "");

    const output = await new Promise<string>((resolve, reject) =>
      execFile("bash", ["-c", script], { cwd: this.folder, env, timeout: forReal ? 300_000 : 60_000 }, (error, stdout, stderr) => {
        // A command may end with a mistake on purpose. Then the tutorial shows its message.
        if (error && !prints) reject(new Error(plain(`${code}\n${stdout}${stderr}`)));
        else resolve(plain(stdout + stderr));
      }),
    );
    this.folder = (await readFile(place, "utf8")).trim();
    if (prints !== undefined) expectText(code, output, prints);
    return output;
  }

  async stop(): Promise<void> {
    for (const { pid } of this.#running) {
      try {
        process.kill(-pid, "SIGKILL");
      } catch {
        // It has already stopped.
      }
    }
    if (!relative(tmpdir(), this.#root).startsWith("..")) await rm(this.#root, { recursive: true, force: true });
  }

  #replaced(line: string): string {
    const { instead, always } = this.#options;
    const found = Object.entries({ ...(!forReal && instead), ...always }).find(([start]) => line.startsWith(start));
    return found ? found[1] : line;
  }

  /** Until everything that runs has started again with the new files. Some programs take them without starting again. */
  async #ready(): Promise<void> {
    const start = Date.now();
    const isBusy = ({ output, prints }: Running) => !output.includes(prints) && Date.now() - start < (output === "" ? 2_000 : 15_000);
    while (this.#running.some(isBusy)) await new Promise((resolve) => setTimeout(resolve, 50));
    for (const program of this.#running) program.output = program.prints;
  }

  #keepRunning(script: string, env: NodeJS.ProcessEnv, prints: string): Promise<string> {
    // A group of its own, so that everything that it has started ends with it.
    const program = spawn("bash", ["-c", script], { cwd: this.folder, env, detached: true });
    const running: Running = { pid: program.pid!, prints, output: "" };
    this.#running.push(running);
    return new Promise((resolve, reject) => {
      const listen = (chunk: Buffer) => {
        running.output += plain(chunk.toString());
        if (running.output.includes(prints)) resolve(running.output);
      };
      program.stdout.on("data", listen);
      program.stderr.on("data", listen);
      program.on("exit", () => reject(new Error(`It has stopped: ${running.output}`)));
      setTimeout(() => reject(new Error(`It did not print "${prints}": ${running.output}`)), 20_000).unref();
    });
  }
}

/** Without colors. */
// eslint-disable-next-line no-control-regex
const plain = (text: string) => text.replaceAll(/\u001b\[[\d;]*m/g, "");

function expectText(code: string, output: string, prints: string): void {
  const clean = (text: string) => text.split("\n").map((line) => line.trimEnd()).join("\n").trim();
  if (!clean(output).includes(clean(prints))) throw new Error(`${code}\n\nThe tutorial says:\n${prints}\n\nIt prints:\n${output}`);
}
