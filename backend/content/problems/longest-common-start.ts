import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

const raw = String.raw;

export const longestCommonStart = defineProblem<string[]>({
  slug: "longest-common-start",
  title: "Longest Common Start",
  category: "algorithms",
  difficulty: "easy",
  minutes: 20,
  tags: ["text", "lists"],
  summary: "Find a good folder name for a pile of photos.",
  statement: [
    "An app puts photos that belong together into one folder. The folder gets the longest text with which all their file names begin.",
    "Find this text. For `beach-01`, `beach-02` and `beach-day` it is `beach-`.",
    "If the names do not even share their first character, there is no such text.",
  ],
  given: ["The first line holds `n`, the number of files.", "Each of the next `n` lines holds one file name."],
  wanted: ["Print the longest common start. Print `none` when there is none."],
  limits: [
    "There are 1 to 1,000 names. With only one name, the whole name is the answer.",
    "Each name has 1 to 100 characters: small letters, digits and `-`.",
    "Several files can have the same name. No name is `none`.",
  ],
  hints: [
    "Compare the names position by position: do all of them have the same first character? And the same second one?",
    "Stop at the first position where one name is different, or where one name has ended already.",
    "Another way: take the first name as a guess. For each other name, cut the end of the guess off until the name begins with it.",
    "The guess can never get longer, so one walk through all names is enough.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const [, ...names] = require("fs").readFileSync(0, "utf8").trim().split("\n");

function commonStart(names) {
  // Write your answer here
  return "";
}

console.log(commonStart(names) || "none");
`,
    python: raw`def common_start(names):
    # Write your answer here
    return ""


names = [input() for _ in range(int(input()))]
print(common_start(names) or "none")
`,
    java: raw`import java.util.*;

class Main {
  static String commonStart(String[] names) {
    // Write your answer here
    return "";
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    String[] names = new String[in.nextInt()];
    for (int i = 0; i < names.length; i++) names[i] = in.next();
    String start = commonStart(names);
    System.out.println(start.isEmpty() ? "none" : start);
  }
}
`,
    c: raw`#include <stdio.h>
#include <string.h>

static char names[1000][101];

// Return how many characters all names share at their beginning
int common_start(int n, char names[][101]) {
  // Write your answer here
  return 0;
}

int main(void) {
  int n;
  scanf("%d", &n);
  for (int i = 0; i < n; i++) scanf("%100s", names[i]);
  int length = common_start(n, names);
  if (length == 0) printf("none\n");
  else printf("%.*s\n", length, names[0]);
}
`,
    cpp: raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

string commonStart(const vector<string>& names) {
  // Write your answer here
  return "";
}

int main() {
  int n;
  cin >> n;
  vector<string> names(n);
  for (string& name : names) cin >> name;
  string start = commonStart(names);
  cout << (start.empty() ? "none" : start) << endl;
}
`,
  },
  examples: [
    { case: ["beach-01", "beach-02", "beach-day"], explanation: "All three begin with `beach-`. Then comes 0 in two of them and d in the third." },
    { case: ["party", "party-2", "park"], explanation: "The first two share the whole word `party`, but the last one shares only `par` with them." },
    { case: ["cat", "dog", "cat-2"], explanation: "The first characters are different already." },
  ],
  hidden: (random) => [
    ["birthday-2026"],
    ["same", "same", "same"],
    ["trip-day-2", "trip-day", "trip-day-10"],
    ["xa", "ya", "za"],
    ["lake-1", "lake-1", "lake-1", "lake-2"],
    ["tent-a-x", "tent-b-x", "tent-c-x"],
    names(random, 30, 12),
    names(random, 200, 60),
    names(random, 1_000, 97),
    // Only the very last name is different.
    [...names(random, 999, 90), "z9"],
  ],
  write: (all) => `${all.length}\n${all.join("\n")}\n`,
  solve(all) {
    const [first = ""] = all;
    let length = 0;
    while (length < first.length && all.every((name) => name[length] === first[length])) length += 1;
    return `${first.slice(0, length) || "none"}\n`;
  },
});

/** The start has this many characters, and at most three more follow. */
function names(random: Random, count: number, length: number): string[] {
  const word = (size: number) => Array.from({ length: size }, () => random.pick([..."abcdefgh123-"])).join("");
  const start = word(length);
  // The first two are different right after the start, so nothing longer is shared by chance.
  return [`${start}k1`, `${start}m`, ...Array.from({ length: count - 2 }, () => start + word(random.between(0, 3)))];
}
