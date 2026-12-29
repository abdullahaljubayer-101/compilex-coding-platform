import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

export const parseQuery = defineProblem<string>({
  slug: "parse-a-query-string",
  title: "Parse a Query String",
  category: "backend",
  difficulty: "easy",
  minutes: 20,
  tags: ["text", "web addresses"],
  summary: "Read the part of a web address after the question mark.",
  statement: [
    "In the address `/shop?color=red&size=40`, the part after the question mark is the query. It tells the server what the visitor wants to see.",
    "Write the function `parseQuery`. It gets the query as text and gives back an object with its names and values.",
    "- The text can start with a `?`. Leave it out.",
    "- The pairs are separated by `&`. Skip empty ones, like in `a=1&&b=2`.",
    "- The first `=` separates the name from the value. Everything after it belongs to the value.",
    "- A name without a `=` has an empty text as its value.",
    "- A `+` means a space. Signs like `%26` stand for another character. `decodeURIComponent` knows them. This holds for names and for values.",
    "- When a name comes more than once, its value is a list with all of them in their order.",
    "Values are always text, also when they look like a number.",
  ],
  given: ["`text`, the query."],
  wanted: ["Return an object. The order of the names does not matter."],
  limits: ["The text has at most 2,000 characters.", "Every `%` is followed by a right code, so decoding never fails."],
  hints: [
    "`text.split(\"&\")` gives the pairs. `indexOf(\"=\")` finds the place where a pair must be cut.",
    "The order of the steps matters. If you decode first and split afterwards, a `%26` in a value turns into a `&` that cuts the pair in two.",
    "Replace each `+` before you decode. A real plus sign arrives as `%2B`, and it must stay a plus.",
    "For a name that comes again, there are two cases: the value is still a text, or it is a list already.",
  ],
  kind: { type: "function", name: "parseQuery" },
  checker: "json",
  starters: {
    javascript: `function parseQuery(text) {
  const result = {};
  // Write your answer here
  return result;
}
`,
  },
  examples: [
    { case: "?color=red&size=40", explanation: "Two pairs. The size stays a text." },
    { case: "tag=new&tag=sale&page=2", explanation: "The name tag comes twice, so its value is a list." },
    { case: "q=red+shoes%20%26+socks&debug", explanation: "Both + and %20 are spaces, and %26 is the sign &. The name debug has no value." },
  ],
  hidden: (random) => [
    "",
    "?",
    "&&a=1&&",
    "formula=a=b=c",
    "empty=&also",
    "plus=1%2B1&space=1+1",
    "first+name=Asha&last%20name=O%27Neil",
    "a=1&b=2&a=3&a=4",
    "a=&a=&a",
    "city=%E0%A6%A2%E0%A6%BE%E0%A6%95%E0%A6%BE&sign=%25&question=%3F",
    "next=%2Fshop%3Fcolor%3Dred%26size%3D40&from=mail",
    "?name=?",
    query(random, 8),
    query(random, 40),
  ],
  write: (text) => JSON.stringify([text]),
  solve(text) {
    const result = new Map<string, string | string[]>();
    for (const [name, value] of new URLSearchParams(text)) {
      const known = result.get(name);
      result.set(name, known === undefined ? value : [known, value].flat());
    }
    return JSON.stringify(Object.fromEntries(result));
  },
});

function query(random: Random, pairs: number): string {
  const words = ["red", "blue shoes", "50%", "a&b", "x=y", "1+1", "ä", "what?", "", "0"];
  const names = ["color", "tag", "page", "sort by", "max", "user-id"];
  return new URLSearchParams(Array.from({ length: pairs }, (): [string, string] => [random.pick(names), random.pick(words)])).toString();
}
