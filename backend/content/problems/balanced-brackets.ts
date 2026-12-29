import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

const raw = String.raw;
const closingFor: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

export const balancedBrackets = defineProblem<string>({
  slug: "balanced-brackets",
  title: "Balanced Brackets",
  category: "algorithms",
  difficulty: "easy",
  minutes: 20,
  tags: ["text", "stacks"],
  summary: "Find the first wrong bracket in a line of code.",
  statement: [
    "A code editor marks the place where a bracket is wrong. You write the check behind it, for a single line.",
    "There are three kinds of brackets: `()`, `[]` and `{}`. A closing bracket must fit the last bracket that is still open. So `{[]}` is right, and `{[}]` is not.",
    "Read the line from left to right:",
    "- If a closing bracket does not fit the last open one, or if nothing is open, its position is the answer. Do not look any further.",
    "- If the line ends and some brackets are still open, the answer is the position of the last one of them.",
    "- If nothing is wrong, the answer is `ok`.",
    "The first character has the position 1. All characters count, also letters and spaces.",
  ],
  given: ["One line of text."],
  wanted: ["Print the position of the wrong bracket, or `ok`."],
  limits: ["The line has 1 to 10,000 characters.", "It can hold letters, digits, spaces and the signs `( ) [ ] { } ; = + . ,`.", "It neither starts nor ends with a space."],
  hints: [
    "Letters, digits and spaces change nothing. Only brackets matter, but keep counting the positions.",
    "Counting the open brackets of each kind is not enough: `{[}]` has the right numbers and is still wrong.",
    "Keep a list of all brackets that are open. A new one goes to the end. A closing one must fit the one at the end, which then leaves the list. Such a list is called a stack.",
    "Put the position into the list too. Then you know the answer when the line ends too early.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const line = require("fs").readFileSync(0, "utf8").trimEnd();

// Return the position of the wrong bracket, or 0 when nothing is wrong
function findMistake(line) {
  // Write your answer here
  return 0;
}

console.log(findMistake(line) || "ok");
`,
    python: raw`# Return the position of the wrong bracket, or 0 when nothing is wrong
def find_mistake(line):
    # Write your answer here
    return 0


print(find_mistake(input()) or "ok")
`,
    java: raw`import java.util.*;

class Main {
  // Return the position of the wrong bracket, or 0 when nothing is wrong
  static int findMistake(String line) {
    // Write your answer here
    return 0;
  }

  public static void main(String[] args) {
    int position = findMistake(new Scanner(System.in).nextLine());
    System.out.println(position == 0 ? "ok" : "" + position);
  }
}
`,
    c: raw`#include <stdio.h>
#include <string.h>

// Return the position of the wrong bracket, or 0 when nothing is wrong
int find_mistake(const char *line) {
  // Write your answer here
  return 0;
}

int main(void) {
  static char line[10002];
  scanf("%10001[^\n]", line);
  int position = find_mistake(line);
  if (position == 0) printf("ok\n");
  else printf("%d\n", position);
}
`,
    cpp: raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

// Return the position of the wrong bracket, or 0 when nothing is wrong
int findMistake(const string& line) {
  // Write your answer here
  return 0;
}

int main() {
  string line;
  getline(cin, line);
  int position = findMistake(line);
  if (position == 0) cout << "ok" << endl;
  else cout << position << endl;
}
`,
  },
  examples: [
    { case: "list[i] = (a + b);", explanation: "Both pairs are complete, so nothing is wrong." },
    { case: "{[}]", explanation: "The bracket at position 3 wants to close `{`, but `[` was opened later and must be closed first." },
    { case: "if (ready) { go(1);", explanation: "Position 12 opens a bracket that nobody closes." },
  ],
  hidden: (random) => [
    "no brackets here",
    ") starts too early",
    "a(b)c]",
    "((())",
    "[(])",
    "{}{}[](",
    "(((a)b)c",
    nested(random, 40),
    nested(random, 300).replace(/[)\]}](?=[^)\]}]*$)/, ""),
    withWrongKind(random, nested(random, 800)),
    withWrongKind(random, nested(random, 9_000)),
    `${"([{".repeat(1_600)}x${"}])".repeat(1_600)}`,
    "(".repeat(10_000),
  ],
  write: (line) => `${line}\n`,
  solve(line) {
    const open: { sign: string; position: number }[] = [];
    for (const [index, sign] of [...line].entries()) {
      if (sign in closingFor) open.push({ sign, position: index + 1 });
      else if (")]}".includes(sign) && closingFor[open.pop()?.sign ?? ""] !== sign) return `${index + 1}\n`;
    }
    return `${open.at(-1)?.position ?? "ok"}\n`;
  },
});

/** A right line of about this length. */
function nested(random: Random, length: number): string {
  const open: string[] = [];
  let line = "x";
  while (line.length + open.length < length) {
    const choice = random.between(1, 10);
    if (choice <= 3) line += random.pick(["a", "b1", " = ", "; ", "c.d"]);
    else if (choice <= 7 || open.length === 0) {
      const sign = random.pick(["(", "[", "{"]);
      open.push(closingFor[sign]!);
      line += sign;
    } else line += open.pop()!;
  }
  return `${line}${open.toReversed().join("")};`;
}

/** Changes one closing bracket, somewhere in the last third. */
function withWrongKind(random: Random, line: string): string {
  const from = line.indexOf(")", random.between(Math.floor(line.length * 0.6), Math.floor(line.length * 0.7)));
  return from < 0 ? `${line})` : `${line.slice(0, from)}]${line.slice(from + 1)}`;
}
