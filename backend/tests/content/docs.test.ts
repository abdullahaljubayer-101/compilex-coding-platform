import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { badges } from "@compilex/shared";
import { courses } from "../../content/courses/index.ts";
import { problems } from "../../content/problems/index.ts";
import { tutorials } from "../../content/tutorials/index.ts";

const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFile(new URL(path, root), "utf8");
const pages = ["README.md", ...(await readdir(new URL("docs/", root))).filter((name) => name.endsWith(".md")).map((name) => `docs/${name}`)];

describe("the texts about the project", () => {
  it.each(pages)("%s links only to files that are there, and uses the normal hyphen", async (page) => {
    const text = await read(page);
    const links = [...text.matchAll(/\]\((?!https?:|#|mailto:)([^)#]+)[^)]*\)/g)].map(([, link]) => link!);
    expect(links.filter((link) => !existsSync(new URL(link, new URL(page, root))))).toEqual([]);
    expect(text).not.toMatch(/[\u2013\u2014]/);
  });

  it("name only commands that exist", async () => {
    const scripts = new Map<string, string[]>();
    for (const folder of ["", "backend/", "frontend/", "e2e/"]) {
      const { scripts: found } = JSON.parse(await read(`${folder}package.json`)) as { scripts: Record<string, string> };
      scripts.set(folder.replace("/", ""), Object.keys(found));
    }
    for (const page of pages) {
      for (const [command, name = "", rest = ""] of (await read(page)).matchAll(/npm run ([\w:-]+)([^\n`]*)/g)) {
        const workspace = rest.match(/--workspace (\w+)/)?.[1] ?? "";
        expect(scripts.get(workspace), `${page}: ${command}`).toContain(name);
      }
    }
  });

  it("have the right numbers in the README", async () => {
    const text = await read("README.md");
    const lessons = courses.flatMap((course) => course.lessons).length;
    for (const fact of [`${problems.length} problems`, `${courses.length} courses with ${lessons} lessons`, `${tutorials.length} step-by-step tutorials`, `${badges.length} badges`]) {
      expect(text).toContain(fact);
    }
  });

  it("list every setting of the API in the example file", async () => {
    const names = (text: string, pattern: RegExp) => [...new Set([...text.matchAll(pattern)].map(([, name]) => name!))].toSorted();
    const known = names(await read("backend/src/config/environment.ts"), /^ {4}([A-Z][A-Z_]+):/gm);
    const listed = names(await read("backend/.env.example"), /^([A-Z_]+)=/gm);
    // Vercel and Node.js set the first two, and the third one has a value that is right for nearly everybody.
    const others = ["NODE_ENV", "VERCEL", "DATABASE_MAX_CONNECTIONS"];
    expect(listed.filter((name) => name !== "MIGRATION_DATABASE_URL")).toEqual(known.filter((name) => !others.includes(name)));
  });
});
