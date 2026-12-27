import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUnavailableCodeRunner } from "../../src/adapters/runner/unavailable.ts";
import { createSandboxCodeRunner, longestStartMs } from "../../src/adapters/runner/vercel-sandbox.ts";
import { runnerVersion } from "../../src/adapters/runner/talk.ts";
import { machineStartCpuMs } from "../../src/policies/run-limits.ts";
import type { RunJob } from "../../src/ports/code-runner.ts";
import { testLimits } from "./code-runner.contract.ts";

// The real library of Vercel talks to a pretended Vercel here. What only a real sandbox can prove is in
// tests/live/sandbox.live.ts.

const job: RunJob = { program: { kind: "program", language: "c", code: "int main(void) {}" }, inputs: ["hidden input"], limits: testLimits };
const result = { outcome: "finished", output: "1", errors: "", exitCode: 0, signal: null, cpuMs: 1, memoryMb: null };
const ready = { event: "ready", version: runnerVersion };
const compiled = { event: "compiled", message: null, cpuMs: 5 };
const done = { event: "done", results: [result], cpuMs: 9 };

const session = {
  ...{ id: "session-1", memory: 2048, vcpus: 1, region: "iad1", timeout: 60_000, status: "running" },
  ...{ requestedAt: 1, createdAt: 1, updatedAt: 1, cwd: "/vercel/sandbox" },
};
const sandbox = { name: "box-1", persistent: false, createdAt: 1, updatedAt: 1, currentSessionId: "session-1", status: "running" };
const command = { id: "command-1", name: "python3", args: [], cwd: "/", sessionId: "session-1", exitCode: null, startedAt: 1 };

/** Plays the part of Vercel: `says` is what the runner script prints, and `answers` replaces single answers. */
function pretendVercel(says: object[], answers: Record<string, (signal: AbortSignal) => Response | Promise<Response>> = {}, startLimitMs?: number) {
  const requests: { what: string; body: Record<string, unknown> }[] = [];
  const written: string[] = [];
  const usual: typeof answers = {
    create: () => Response.json({ sandbox, session, routes: [] }),
    start: () => Response.json({ command }),
    logs: () =>
      new Response(
        [{ stream: "stderr", data: "a warning\n" }, ...says.map((line) => ({ stream: "stdout", data: `${JSON.stringify(line)}\n` }))]
          .map((line) => JSON.stringify(line))
          .join("\n") + "\n",
        { headers: { "content-type": "application/x-ndjson" } },
      ),
    write: () => Response.json({ command, bytesWritten: Buffer.byteLength(written.join("")) }),
    stop: () => Response.json({ sandbox, session: { ...session, status: "stopped", activeCpuDurationMs: 340 } }),
    delete: () => Response.json({ sandbox }),
    find: () => Response.json({ sandbox, session, routes: [], resumed: false }),
  };
  const nameOf = (method: string, path: string) => {
    if (method === "DELETE") return "delete";
    if (path === "/v3/sandboxes") return "create";
    if (/^\/v\d\/sandboxes\/judge-[\w-]+$/.test(path)) return "find";
    return { cmd: "start", logs: "logs", stdin: "write", stop: "stop" }[path.split("/").at(-1)!] ?? path;
  };
  const pretended = (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const what = nameOf(init?.method ?? "GET", url.pathname.replace(/^\/api/, ""));
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    requests.push({ what, body });
    if (typeof body["data"] === "string") written.push(Buffer.from(body["data"], "base64").toString());
    const answer = answers[what] ?? usual[what];
    const signal = init?.signal ?? new AbortController().signal;
    return answer ? Promise.resolve(answer(signal)) : Promise.reject(new Error(`Nobody expected ${what}`));
  };
  const runner = createSandboxCodeRunner({ snapshotId: "snap_1", fetch: pretended, ...(startLimitMs && { startLimitMs }) });
  return { runner, requests, written, asked: () => requests.map(({ what }) => what) };
}

const refuse = (status: number) => () => Response.json({ error: { code: "x", message: "no" } }, { status });

beforeEach(() => {
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
  vi.stubEnv("VERCEL_TOKEN", "only-for-tests");
  vi.stubEnv("VERCEL_TEAM_ID", "team_1");
  vi.stubEnv("VERCEL_PROJECT_ID", "prj_1");
  vi.stubEnv("CI", "1");
  return () => vi.unstubAllEnvs();
});

it("runs a job in a new and closed machine and destroys it", async () => {
  const { runner, requests, written, asked } = pretendVercel([ready, compiled, done]);
  // Vercel counts more processor time than the script can see, and that number wins.
  expect(await runner.run(job)).toEqual({ compileError: null, results: [result], cpuMs: 340 });

  expect(asked().slice(-2)).toEqual(["stop", "delete"]);
  const { body } = requests[0]!;
  expect(body).toMatchObject({
    source: { type: "snapshot", snapshotId: "snap_1" },
    networkPolicy: { mode: "deny-all" },
    persistent: false,
    resources: { vcpus: 1 },
    timeout: 60_000,
    region: "iad1",
    ports: [],
  });
  expect(body["env"]).toBeUndefined();
  expect(body["credentials"]).toBeUndefined();

  const start = requests.find(({ what }) => what === "start")!.body;
  expect(start).toMatchObject({ command: "python3", args: ["-I", "/opt/judge/runner"], sudo: true, env: {} });
  expect(written).toHaveLength(2);
  expect(written[0]).toContain("int main");
  expect(written[0]).not.toContain("hidden input");
  expect(written[1]).toContain("hidden input");
});

it("destroys the machine also when the program cannot be compiled", async () => {
  const { runner, asked } = pretendVercel([ready, { ...compiled, message: "error: missing ;" }]);
  expect(await runner.run(job)).toMatchObject({ compileError: "error: missing ;", results: [] });
  expect(asked().slice(-2)).toEqual(["stop", "delete"]);
});

it.each([
  ["the script stops early", [ready], {}],
  ["the script is an old one", [{ ...ready, version: 0 }, compiled, done], {}],
  ["the script cannot start", [ready, compiled, done], { start: refuse(400) }],
  ["the code does not arrive", [ready, compiled, done], { write: refuse(410) }],
  [
    "the machine ends in the middle",
    [],
    {
      logs: () =>
        new Response(`${JSON.stringify({ stream: "error", data: { code: "sandbox_stopped", message: "stopped" } })}\n`, {
          headers: { "content-type": "application/x-ndjson" },
        }),
    },
  ],
])("invents nothing and destroys the machine when %s", async (_what, says, answers) => {
  const { runner, asked } = pretendVercel(says, answers);
  await expect(runner.run(job)).rejects.toMatchObject({ name: "RunnerUnavailable", reason: "broken", hadMachine: true });
  expect(asked().slice(-2)).toEqual(["stop", "delete"]);
});

describe("a machine that does not get ready", () => {
  const noAnswer = (signal: AbortSignal) =>
    new Promise<Response>((_resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason as Error)));
  /** The connection is there, but nothing comes for a while, or never. */
  const logsAfter = (wait: number, lines: object[], first: object[] = []) => (signal: AbortSignal) => {
    const text = (messages: object[]) =>
      new TextEncoder().encode(messages.map((line) => `${JSON.stringify({ stream: "stdout", data: `${JSON.stringify(line)}\n` })}\n`).join(""));
    const body = new ReadableStream<Uint8Array>({
      start(stream) {
        if (first.length > 0) stream.enqueue(text(first));
        const timer = setTimeout(() => {
          stream.enqueue(text(lines));
          stream.close();
        }, wait);
        signal.addEventListener("abort", () => {
          clearTimeout(timer);
          stream.error(signal.reason);
        });
      },
    });
    return new Response(body, { headers: { "content-type": "application/x-ndjson" } });
  };

  it.each([
    ["the script never answers", { logs: logsAfter(60_000, []) }, ["stop", "delete"]],
    ["the command never starts", { start: noAnswer }, ["stop", "delete"]],
    ["its creation is never confirmed", { create: noAnswer }, ["find", "stop", "delete"]],
  ])("is stopped after a short time when %s", async (_what, answers, last) => {
    const { runner, asked } = pretendVercel([], answers, 100);
    const began = performance.now();
    await expect(runner.run(job)).rejects.toMatchObject({ reason: "no_start", hadMachine: true, cpuMs: 340 });
    expect(performance.now() - began).toBeLessThan(3_000);
    expect(asked().slice(-last.length)).toEqual(last);
  });

  it("counts as one when nobody knows whether it was there", async () => {
    const { runner } = pretendVercel([], { create: noAnswer, find: refuse(404) }, 100);
    await expect(runner.run(job)).rejects.toMatchObject({ reason: "no_start", hadMachine: true, cpuMs: undefined });
  });

  it("is not mixed up with a program that takes long after the start", async () => {
    const { runner } = pretendVercel([], { logs: logsAfter(400, [compiled, done], [ready]) }, 200);
    expect(await runner.run(job)).toMatchObject({ results: [result] });
  });

  it("gets much less time than a whole job", () => expect(longestStartMs).toBeLessThanOrEqual(15_000));
});

it("still gives the result when the machine cannot be destroyed, because it ends by itself", async () => {
  const { runner } = pretendVercel([ready, compiled, done], { stop: refuse(400), delete: refuse(400) });
  // Vercel gave no number then, so the usual time of a start is added.
  expect(await runner.run(job)).toEqual({ compileError: null, results: [result], cpuMs: 9 + machineStartCpuMs });
});

it.each([
  ["the free amount is used up", 402, "used_up"],
  ["too many machines run", 429, "busy"],
  ["the snapshot is gone", 404, "broken"],
  ["Vercel has a problem", 500, "broken"],
])("says so when %s", async (_what, status, reason) => {
  const { runner, asked } = pretendVercel([], { create: refuse(status) });
  await expect(runner.run(job)).rejects.toMatchObject({ name: "RunnerUnavailable", reason, hadMachine: false });
  expect(new Set(asked())).toEqual(new Set(["create"]));
});

it("a live site without a prepared machine runs nothing", async () => {
  await expect(createUnavailableCodeRunner().run(job)).rejects.toMatchObject({ reason: "broken", hadMachine: false });
});
