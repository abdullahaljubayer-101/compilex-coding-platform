import { Sandbox } from "@vercel/sandbox";
import { afterAll, expect, it } from "vitest";
import { machineStartCpuMs } from "../../src/policies/run-limits.ts";
import { contractHelpers, describeCodeRunner } from "../judge/code-runner.contract.ts";
import { createPacedSandbox } from "./pace.ts";
import { report } from "./report.ts";

const { runner, describeUsage } = createPacedSandbox();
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

afterAll(() => report("The languages and the attacks", describeUsage()));
