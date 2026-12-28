import { execFile } from "node:child_process";
import { randomInt } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import { problems } from "../../content/problems/index.ts";
import { tutorials } from "../../content/tutorials/index.ts";
import type { Program, Step } from "../../content/tutorials/tutorial.ts";
import { Follower, forReal } from "../helpers/follow.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";
import { expectCleanText } from "./examples.ts";

let follower: Follower | undefined;
afterEach(() => follower?.stop());

const find = (slug: string) => tutorials.find((tutorial) => tutorial.slug === slug)!;
const minutes = 60_000;
/** Without the Git settings of whoever runs the tests. */
const plainGit = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", LC_ALL: "C" };

describe.each(tutorials)("the tutorial $title", ({ slug, title, summary, result, versions, needs, sections, practice = [], tags }) => {
  it("has clean texts, and says what it needs and leads to", () => {
    const steps = sections.flatMap(({ content }) => content);
    const texts = steps.filter((step) => typeof step === "string");
    const pictures = steps.flatMap((step) => (typeof step === "object" && "pictures" in step ? step.pictures : []));
    expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
    for (const text of [title, summary, result, ...needs, ...texts, ...sections.map((section) => section.title)]) expectCleanText(text);
    for (const { caption, description } of pictures) [caption, description].forEach(expectCleanText);
    for (const step of steps) if (typeof step === "object" && "code" in step) expect(step.code).not.toMatch(/\t|\s$|[ ]\n/);
    for (const list of [versions, needs, tags, texts]) expect(list.length).toBeGreaterThan(0);
    for (const problem of practice) expect(problems.map((known) => known.slug)).toContain(problem);
  });

  it("shows no password and no key", () => {
    const code = JSON.stringify(sections);
    expect(code).not.toMatch(/(password|secret|token|api_?key)["']?\s*[:=]\s*["'][^"'$]/i);
    expect(code).not.toMatch(/gh[pousr]_|github_pat_|sk-|BEGIN [A-Z ]*PRIVATE KEY|:\/\/\w+:[^$]\w*@/);
  });
});

const isProgram = (step: Step): step is Program => typeof step === "object" && "language" in step && step.language === "javascript" && !("file" in step);

describe("the small programs between the steps", () => {
  const programs = tutorials.flatMap(({ slug, sections }) =>
    sections
      .flatMap(({ content }) => content.filter((step) => isProgram(step)))
      .map((step, index) => ({ name: `${slug}, program ${index + 1}`, ...step })),
  );

  it.each(programs)("print what the text says: $name", async ({ code, prints }) => {
    const { stdout } = await promisify(execFile)(process.execPath, ["--input-type=module", "--eval", code], { env: { ...process.env, FORCE_COLOR: "0" } });
    expect(stdout.trimEnd()).toBe(prints);
  });
});

/** Like somebody in the same Wi-Fi, who calls this computer by its address in the network. */
async function expectOnlyThisComputer(port: number) {
  const outside = Object.values(networkInterfaces()).flat().filter((address) => address?.family === "IPv4" && !address.internal);
  for (const { address } of outside.filter((entry) => entry !== undefined)) {
    await expect(fetch(`http://${address}:${port}`), address).rejects.toThrow("fetch failed");
  }
}

describe("somebody who follows the tutorial", () => {
  it.skipIf(!testServerUrl && !forReal)("about the REST API gets a server that keeps books and answers wrong requests", async () => {
    // Somebody who has followed the tutorial before may have a container with the same name, and that one stays.
    let hasOwnContainer = false;
    const database = forReal ? null : await createPreparedDatabase(testServerUrl!);
    const port = database ? randomInt(20_000, 30_000) : 3000;
    try {
      follower = await Follower.start({
        ...(database && { ports: { usual: 3000, own: port } }),
        instead: {
          'echo "DATABASE_URL': `echo "DATABASE_URL=${database?.adminUrl}" > .env`,
          "docker run": "true",
          "until docker": "true",
          "docker exec": `node --env-file=.env --input-type=module -e '
            import { readFileSync } from "node:fs";
            import pg from "pg";
            const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
            await client.connect();
            console.log((await client.query(readFileSync("schema.sql", "utf8"))).command + " TABLE");
            await client.end();'`,
          "docker stop": "true",
        },
      });
      // Every step compares its output with the text.
      await follower.follow(find("rest-api-with-node-and-express"), async (section) => {
        hasOwnContainer ||= forReal && section.startsWith("2.");
        if (/^[356]\./.test(section)) await expectOnlyThisComputer(port);
        // Some computers know `localhost` by two addresses, and the API answers only at the second one.
        if (section.startsWith("6.")) {
          await follower!.run({ code: `curl -s --resolve localhost:${port}:[::1],127.0.0.1 localhost:${port}/books`, prints: "Rain on the River" });
          await follower!.run({ code: `curl -s --resolve localhost:${port}:127.0.0.2,127.0.0.1 localhost:${port}/books`, prints: "Rain on the River" });
        }
      });
    } finally {
      if (hasOwnContainer) await follower?.run({ code: "docker rm --force --volumes reading-list-db" });
      await follower?.stop();
      await database?.drop();
    }
  }, 5 * minutes);

  it("about closures gets three tools, and tests that notice a mistake in them", async () => {
    follower = await Follower.start();
    await follower.follow(find("javascript-closures"));
    const tools = await readFile(join(follower.folder, "tools.mjs"), "utf8");
    await writeFile(join(follower.folder, "tools.mjs"), tools.replace("    clearTimeout(timer);\n", ""));
    await follower.run({ code: "node --test", prints: "ℹ pass 2\nℹ fail 1" });
  }, minutes);

  it("about Git solves a conflict, a rejected push and a published mistake", async () => {
    follower = await Follower.start({ env: plainGit });
    let beforeMerge = "";
    await follower.follow(find("git-workflow-for-teams"), async (section) => {
      if (section.startsWith("3.")) beforeMerge = await follower!.run({ code: "git -C ../omar log --oneline mint-tea" });
      if (!section.startsWith("4.")) return;
      // The way out that the text promises for part 5.
      await follower!.run({ code: "cd ../omar\ngit fetch\ngit merge origin/main", prints: "CONFLICT" });
      await follower!.run({ code: "git merge --abort\ncat menu.txt", prints: "Mint tea 30\nCoffee 35\nCake 50" });
      expect(await follower!.run({ code: "git log --oneline mint-tea" })).toBe(beforeMerge);
    });
  }, minutes);

  it("about GitHub Actions gets an app that the workflow can test and build from a fresh copy", async () => {
    const person = { NAME: "Reader", EMAIL: "reader@example.com" };
    const names = Object.entries(person).flatMap(([key, value]) => ["AUTHOR", "COMMITTER"].map((role) => [`GIT_${role}_${key}`, value]));
    const own = randomInt(20_000, 30_000);
    follower = await Follower.start({
      env: { ...plainGit, ...(Object.fromEntries(names) as Record<string, string>) },
      ...(!forReal && { ports: { usual: 5173, own } }),
      instead: { "npm run dev": `npm run dev -- --port ${own} --strictPort` },
      always: {
        // GitHub itself cannot be part of a test, so an empty repository next to the project takes its place.
        "git remote add": "git init --quiet --bare --initial-branch=main ../github.git && git remote add origin ../github.git",
      },
    });
    const tutorial = find("deploying-react-with-github-actions");
    await follower.follow(tutorial);

    const workflow = await readFile(join(follower.folder, ".github/workflows/deploy.yml"), "utf8");
    const steps = [...workflow.matchAll(/^ +- run: (.+)$/gm)].map(([, command]) => command!);
    expect(steps).toEqual(["npm ci", "npm test", "npm run build"]);
    await follower.run({ code: ["cd ..", "git clone --quiet github.git robot", "cd robot", "git status --short --ignored", ...steps, "ls dist"].join("\n"), prints: "assets\nindex.html" });
    for (const { name, version } of tutorial.versions.filter((entry) => entry.name.startsWith("actions/"))) expect(workflow).toContain(`${name}@${version}\n`);

    // The branch with the mistake stops at the tests, so nothing after them happens.
    const stopped = follower.run({ code: ["git switch --quiet try-to-break-it", "rm -r dist", ...steps].join("\n") });
    await expect(stopped).rejects.toThrow("Tests  2 failed (2)");
    await follower.run({ code: "test ! -e dist" });
  }, 2 * minutes);
});
