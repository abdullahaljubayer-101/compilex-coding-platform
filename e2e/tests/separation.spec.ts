import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const frontend = join(import.meta.dirname, "../../frontend");

function readAll(folder: string): { file: string; text: string }[] {
  return readdirSync(join(frontend, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(tsx?|jsx?|css|html|map)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .map((file) => ({ file, text: readFileSync(file, "utf8") }));
}

test("the frontend does not know Supabase, neither its code nor what the browser gets", () => {
  const files = [
    ...readAll("src"),
    ...readAll("dist"),
    { file: "package.json", text: readFileSync(join(frontend, "package.json"), "utf8") },
  ];

  expect(files.length).toBeGreaterThan(10);
  expect(files.filter(({ text }) => /supabase/i.test(text)).map(({ file }) => file)).toEqual([]);
});
