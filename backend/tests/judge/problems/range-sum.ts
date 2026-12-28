import { rangeSum } from "../../../content/problems/range-sum.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

/** `start` prepares the road. In C it stands outside of the functions, and in C++ and Java `fields` stands before it. */
function answer(language: Answer["language"], start: string, set: string, sum: string, fields = "") {
  const todo = "// Write your answer here";
  switch (language) {
    case "python":
      return complete(rangeSum, language, ["pass  # Write your answer here", start], ["pass  # Write your answer here", set], ["# Write your answer here\n        return -1", sum]);
    case "javascript":
      return complete(rangeSum, language, [todo, start], [todo, set], [`${todo}\n    return -1;`, sum]);
    case "java":
      return complete(rangeSum, language, ["class Road {", `class Road {\n${fields}`], [todo, start], [todo, set], [`${todo}\n    return -1;`, sum]);
    case "c":
      return complete(rangeSum, language, ["int houses;", `int houses;\n${start}`], [todo, set], [`${todo}\n  return -1;`, sum]);
    default:
      return complete(rangeSum, language, ["struct Road {", `struct Road {\n${fields}`], [todo, start], [todo, set], [`${todo}\n    return -1;`, sum]);
  }
}

const python = [
  `self.parcels = [0] * (houses + 1)
        self.tree = [0] * (houses + 1)`,
  `change = parcels - self.parcels[house]
        self.parcels[house] = parcels
        while house < len(self.tree):
            self.tree[house] += change
            house += house & -house`,
  `def up_to(house):
            total = 0
            while house > 0:
                total += self.tree[house]
                house -= house & -house
            return total

        return up_to(end) - up_to(start - 1)`,
] as const;

const setInC = `int change = parcels - boxes[house];
    boxes[house] = parcels;
    for (; house <= houses; house += house & -house) tree[house] += change;`;
const sumInC = `long long total = 0;
    for (; to > 0; to -= to & -to) total += tree[to];
    for (from--; from > 0; from -= from & -from) total -= tree[from];
    return total;`;

const walk = "long long total = 0;\n    for (int house = from; house <= to; house++) total += boxes[house];\n    return total;";

export const rangeSumAnswers: Answers = {
  right: [
    answer("javascript", "this.parcels = new Array(houses + 1).fill(0);\n    this.tree = new Array(houses + 1).fill(0);", `const change = parcels - this.parcels[house];
    this.parcels[house] = parcels;
    for (let i = house; i < this.tree.length; i += i & -i) this.tree[i] += change;`, `let total = 0;
    for (let i = to; i > 0; i -= i & -i) total += this.tree[i];
    for (let i = from - 1; i > 0; i -= i & -i) total -= this.tree[i];
    return total;`),
    answer("python", ...python),
    answer("java", "boxes = new int[houses + 1];\n    tree = new int[houses + 1];", setInC.replace("house <= houses", "house < tree.length"), sumInC.replace("long long", "long"), "  final int[] boxes, tree;\n"),
    answer("c", "int boxes[200001], tree[200001];", setInC, sumInC),
    // Another kind of tree: the leaves are the houses, and each place above holds the sum of its two children.
    answer("cpp", "size = houses + 1;\n    tree.resize(2 * size);", `int place = house + size;
    tree[place] = parcels;
    while (place > 1) {
      place /= 2;
      tree[place] = tree[2 * place] + tree[2 * place + 1];
    }`, `long long total = 0;
    for (from += size, to += size + 1; from < to; from /= 2, to /= 2) {
      if (from % 2 == 1) total += tree[from++];
      if (to % 2 == 1) total += tree[--to];
    }
    return total;`, "  int size;\n  vector<int> tree;\n"),
  ],
  wrong: [
    { mistake: "adds the parcels and does not replace them", ...answer("python", python[0], python[1].replace("parcels - self.parcels[house]", "parcels"), python[2]) },
    { mistake: "leaves out the first house of a part", ...answer("python", python[0], python[1], python[2].replace("up_to(start - 1)", "up_to(start)")) },
    {
      mistake: "adds everything up in a number that is too small",
      ...complete(rangeSum, "c", ["int houses;", "int houses;\nint boxes[200001], tree[200001];"], ["// Write your answer here", setInC], ["// Write your answer here\n  return -1;", sumInC], ["long long total = 0;\n  scanf", "int total = 0;\n  scanf"], ["%lld", "%d"]),
    },
    { mistake: "forgets the last house of the road", ...answer("java", "boxes = new int[houses + 1];\n    tree = new int[houses + 1];", setInC.replace("house <= houses", "house < tree.length - 1"), sumInC.replace("long long", "long"), "  final int[] boxes, tree;\n") },
  ],
  slow: [
    answer("c", "int boxes[200001];", "boxes[house] = parcels;", walk),
    answer("cpp", "boxes.resize(houses + 1);", "boxes[house] = parcels;", walk, "  vector<int> boxes;\n"),
    answer("java", "boxes = new int[houses + 1];", "boxes[house] = parcels;", walk.replace("long long", "long"), "  final int[] boxes;\n"),
    answer("javascript", "this.boxes = new Array(houses + 1).fill(0);", "this.boxes[house] = parcels;", "let total = 0;\n    for (let house = from; house <= to; house++) total += this.boxes[house];\n    return total;"),
    answer("python", "self.boxes = [0] * (houses + 1)", "self.boxes[house] = parcels", "total = 0\n        for house in range(start, end + 1):\n            total += self.boxes[house]\n        return total"),
  ],
};
