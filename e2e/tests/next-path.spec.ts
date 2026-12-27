import { expect, test } from "@playwright/test";
import { safeNextPath } from "../../frontend/src/lib/next-path.ts";

test("only a path on our own site is accepted as the next page", () => {
  for (const path of ["/jobs", "/practice?tab=all", "/people/nadia#bio"]) expect(safeNextPath(path)).toBe(path);
  for (const path of [
    null,
    "",
    "jobs",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "https://evil.example",
    "javascript:alert(1)",
  ]) {
    expect(safeNextPath(path)).toBe("/");
  }
});
