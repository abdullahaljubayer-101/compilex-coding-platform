import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "../test.ts";

const frontend = join(import.meta.dirname, "../../frontend");

function readAll(folder: string): { file: string; text: string }[] {
  return readdirSync(join(frontend, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(tsx?|jsx?|css|html|map)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .map((file) => ({ file, text: readFileSync(file, "utf8") }));
}

/** The privacy page has to name the company, as a word in a sentence. Code and addresses write it in small letters. */
const withoutName = ({ file, text }: { file: string; text: string }) =>
  /PrivacyPage[^/]*$/.test(file) ? text.replaceAll(/\bSupabase\b/g, "") : text;

test("the frontend does not know Supabase, neither its code nor what the browser gets", () => {
  const files = [
    ...readAll("src"),
    ...readAll("dist"),
    { file: "package.json", text: readFileSync(join(frontend, "package.json"), "utf8") },
  ];

  expect(files.length).toBeGreaterThan(10);
  expect(files.filter((file) => /supabase/i.test(withoutName(file))).map(({ file }) => file)).toEqual([]);
});
