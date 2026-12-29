import { isDeepStrictEqual } from "node:util";
import type { Checker } from "./problem.ts";

/** Says whether an output is right. It runs in the API, far away from the program that made the output. */
export function isRight(checker: Checker, expected: string, output: string): boolean {
  if (checker === "text") return tidy(expected) === tidy(output);
  if (checker === "json") return isSameJson(expected, output);
  return isDeepStrictEqual(readRows(checker, expected), readRows(checker, output) ?? "no rows");
}

const tidy = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();

function isSameJson(expected: string, output: string): boolean {
  const [left, right] = [parse(expected), parse(output)];
  return left !== undefined && isDeepStrictEqual(left, right);
}

/** One JSON list in each line. The first one holds the names of the columns, which a learner may choose freely. */
function readRows(checker: Checker, text: string): string[] | null {
  const rows = text.trimEnd().split("\n").map(parse);
  if (!rows.every(Array.isArray)) return null;
  const [names = [], ...values] = rows.map((row) => JSON.stringify(row));
  const width = String((JSON.parse(names as string) as unknown[]).length);
  return [width, ...(checker === "rows" ? values.toSorted() : values)];
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
