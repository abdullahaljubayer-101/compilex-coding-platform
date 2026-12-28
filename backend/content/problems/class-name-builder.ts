import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

type Part = string | number | boolean | null | Part[] | { [name: string]: string | number | boolean | null };

export const classNameBuilder = defineProblem<Part[]>({
  slug: "class-name-builder",
  title: "Class Name Builder",
  category: "frontend",
  difficulty: "easy",
  minutes: 20,
  tags: ["text", "lists"],
  summary: "Build the class names of a button from texts, lists and conditions.",
  statement: [
    "A button on a web page can be big, red or switched off, and each of these adds a class name. Writing `\"button \" + (isBig ? \"button-big\" : \"\")` again and again gets messy. A small helper makes it short.",
    "Write the function `classNames`. It gets a list of parts and gives back one text with all names. A part can be:",
    "- A text like `\"button big\"`. It can hold several names with spaces between them.",
    "- An object like `{ big: true, red: false }`. A name is used when its value is truthy, which means that an `if` would accept it.",
    "- A list with more parts in it. It follows the same rules, and it can hold lists again.",
    "- `null`, `true`, `false` or a number. These add nothing.",
    "In the result, one space stands between two names. A name that comes again is left out, so each name is there only once, at its first place.",
  ],
  given: ["`parts`, the list."],
  wanted: ["Return the text. When there is no name at all, return an empty text."],
  limits: [
    "There are at most 200 parts, and lists are at most 10 levels deep.",
    "The values in an object are texts, numbers, `true`, `false` or `null`. Its names never hold a space.",
    "Texts can have spaces at the start and at the end, and several of them in a row.",
  ],
  hints: [
    "Collect all names in one list first. Joining them with `join(\" \")` comes at the very end.",
    "`text.split(\" \")` gives empty texts when there are two spaces in a row. `filter(Boolean)` removes them.",
    "`typeof null` is `\"object\"`, and so is `typeof []`. So look for `null` first, then for a list with `Array.isArray`, and only then for an object.",
    "For a list in a list, let the function call itself. A `Set` keeps each name once and in the order in which it came.",
  ],
  kind: { type: "function", name: "classNames" },
  checker: "json",
  starters: {
    javascript: `function classNames(parts) {
  const names = [];
  // Write your answer here
  return names.join(" ");
}
`,
  },
  examples: [
    { case: ["button", { big: true, red: false }], explanation: "The value of `red` is false, so this name is left out." },
    { case: ["card  wide", null, ["shadow", ["wide", "open"]]], explanation: "`wide` comes twice and is used once. The two spaces do not matter." },
    { case: [false, { hidden: 0 }], explanation: "An `if` does not accept 0, so there is no name at all." },
  ],
  hidden: (random): Part[][] => [
    [],
    ["  menu   item "],
    ["", "   ", [], [[]], {}],
    [true, 7, 0, null, "only"],
    [{ a: 1, b: "yes", c: "", d: null, e: -1 }],
    ["b a", { a: true, c: true }, "a c d"],
    [{ tab: true }, { tab: false }, "x", { x: false }],
    [[[[[["deep"], "less"]]], "top"]],
    many(random, 12, 2),
    many(random, 60, 5),
    many(random, 200, 9),
  ],
  write: (parts) => JSON.stringify([parts]),
  solve(parts) {
    const names = (part: Part): string[] => {
      if (typeof part === "string") return part.split(" ").filter(Boolean);
      if (Array.isArray(part)) return part.flatMap(names);
      if (typeof part !== "object" || part === null) return [];
      return Object.entries(part).flatMap(([name, isOn]) => (isOn ? [name] : []));
    };
    return JSON.stringify([...new Set(names(parts))].join(" "));
  },
});

function many(random: Random, count: number, depth: number): Part[] {
  const words = ["card", "wide", "open", "big", "red", "menu", "item", "hidden", "active", "left", "right", "dark", "round", "flat"];
  return Array.from({ length: count }, (): Part => {
    const kind = random.between(1, 10);
    if (kind <= 3) return random.pick(words);
    if (kind <= 5) return `${random.pick(words)}${random.pick([" ", "  "])}${random.pick(words)}`;
    if (kind === 6) return random.pick([null, false, true, 3]);
    if (kind <= 8 || depth === 1) return Object.fromEntries([1, 2, 3].map(() => [random.pick(words), random.pick([true, false, 0, 1, "", "on", null])]));
    return many(random, random.between(0, 3), depth - 1);
  });
}
