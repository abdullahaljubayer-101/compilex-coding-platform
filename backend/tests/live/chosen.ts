import { problems } from "../../content/problems/index.ts";
import type { Problem } from "../../content/problems/problem.ts";

/** The way from the command to the tests, because Vitest allows no words of our own behind its command. */
export const chosenProblems = "SANDBOX_PROBLEMS";

/** The problems with these slugs, or all of them. A slug that does not exist is an error, so a typo never tests nothing. */
export function chooseProblems(slugs: string[]): Problem[] {
  const unknown = slugs.filter((slug) => !problems.some((problem) => problem.slug === slug));
  if (unknown.length > 0) {
    throw new Error(`There is no problem ${unknown.join(", ")}. These exist:\n${problems.map(({ slug }) => `  ${slug}`).join("\n")}`);
  }
  return slugs.length > 0 ? problems.filter(({ slug }) => slugs.includes(slug)) : problems;
}
