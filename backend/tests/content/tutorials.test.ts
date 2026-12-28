import { execFile } from "node:child_process";
import { randomInt } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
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
    const { stdout } = await promisify(execFile)(process.execPath, ["--input-type=module", "--eval", code]);
    expect(stdout.trimEnd()).toBe(prints);
  });
});

describe("somebody who follows the tutorial", () => {
  it.skipIf(!testServerUrl && !forReal)("about the REST API gets a server that keeps books and answers wrong requests", async () => {
    const database = forReal ? null : await createPreparedDatabase(testServerUrl!);
    try {
      follower = await Follower.start({
        ...(database && { port: randomInt(20_000, 30_000) }),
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
      await follower.follow(find("rest-api-with-node-and-express"));
    } finally {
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
    // Without the settings of whoever runs the tests.
    follower = await Follower.start({ env: { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", LC_ALL: "C" } });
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
});
