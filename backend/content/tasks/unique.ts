import type { Task } from "./task.ts";

export const unique: Task = {
  slug: "remove-repeats",
  title: "Remove repeats",
  statement: [
    "Write the function removeRepeats. It gets a list of tags and gives back a new list in which each tag appears once.",
    "Keep the order in which the tags appear first. \"React\" and \"react\" are the same tag, and the first spelling stays.",
  ],
  kind: { type: "function", name: "removeRepeats" },
  checker: "json",
  starters: {
    javascript: `function removeRepeats(tags) {
  // Write your answer here
  return tags;
}
`,
  },
  examples: [`[["css", "html", "css"]]`, `[["React", "api", "react"]]`, "[[]]"],
  hidden: (random) => {
    const words = ["css", "CSS", "Html", "html", "api", "API", "sql", "Sql", "node", "Node", "test", "ui"];
    const list = (count: number) => JSON.stringify([Array.from({ length: count }, () => random.pick(words))]);
    return [`[["one"]]`, `[["", ""]]`, `[["constructor", "__proto__", "constructor"]]`, list(3), list(12), list(40), list(500)];
  },
  answer(input) {
    const [tags] = JSON.parse(input) as [string[]];
    const seen = new Set<string>();
    return JSON.stringify(tags.filter((tag) => !seen.has(tag.toLowerCase()) && seen.add(tag.toLowerCase())));
  },
};
