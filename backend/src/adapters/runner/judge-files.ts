import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const judgeFolder = join(import.meta.dirname, "../../../judge");

/** Everything that a machine of the judge is made from: the recipe and the runner script. */
export function readJudgeFiles(): { path: string; content: Buffer }[] {
  return readdirSync(judgeFolder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.parentPath.includes("__pycache__"))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => ({ path: relative(judgeFolder, file).replaceAll(sep, "/"), content: readFileSync(file) }));
}
