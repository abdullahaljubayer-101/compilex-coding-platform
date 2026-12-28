import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `${"add" | "remove" | "count"} ${string}`;

const raw = String.raw;

export const wordSearchTree = defineProblem<Command[]>({
  slug: "word-search-tree",
  title: "Word Search Tree",
  category: "data_structures",
  difficulty: "hard",
  minutes: 60,
  tags: ["trees", "text", "speed"],
  summary: "Say with each typed letter how many names of a shop can still follow.",
  statement: [
    "While you type into the search box of a shop, it shows how many product names start with the letters you have typed so far. New products arrive and old ones leave the shop at the same time.",
    "At the start there are no names. Follow these commands:",
    "- `add lamp` adds the name `lamp`. If the shop has this name already, nothing happens.",
    "- `remove lamp` takes the name `lamp` away. If the shop does not have this name, nothing happens. Longer names like `lampshade` stay.",
    "- `count la` prints how many names of the shop start with `la`. A name also starts with itself, so `lamp` counts for `count lamp` too.",
  ],
  given: ["The first line holds the whole number `n`, the number of commands.", "Each of the next `n` lines holds one command."],
  wanted: ["Print one line for each `count`."],
  limits: [
    "There are 1 to 100,000 commands. 1 to 14,000 of them are `count`.",
    "All `add` commands together use at most 70,000 different names.",
    "Each name and each typed text has 1 to 20 letters from `a` to `z`.",
    "Looking through all names for each `count` is too slow for the longest lists.",
  ],
  hints: [
    "Many names share their first letters. If you save those letters only once, you also need to walk along them only once.",
    "Build a tree of letters. Its root is the empty text, and from each place up to 26 ways go on, one for each letter. So a name is a way down from the root. This tree is called a trie.",
    "Walking to the place of `la` takes only two steps. To know the answer there at once, let each place remember how many names go through it.",
    "`add` adds 1 to each place on its way, and `remove` takes 1 away from each. Before that, find out if the name is there, because otherwise nothing may change.",
    "The place of `lamp` can exist only because of `lampshade`. So each place also needs a mark that says if a name ends right here.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class Names {
  constructor() {
    // Write your answer here
  }

  add(name) {
    // Write your answer here
  }

  remove(name) {
    // Write your answer here
  }

  count(start) {
    // Write your answer here
    return -1;
  }
}

const [, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const names = new Names();
const answers = [];
for (const line of lines) {
  const [command, text] = line.split(" ");
  if (command === "add") names.add(text);
  else if (command === "remove") names.remove(text);
  else answers.push(names.count(text));
}
console.log(answers.join("\n"));
`,
    python: raw`import sys


class Names:
    def __init__(self):
        pass  # Write your answer here

    def add(self, name):
        pass  # Write your answer here

    def remove(self, name):
        pass  # Write your answer here

    def count(self, start):
        # Write your answer here
        return -1


# Faster than input() when the list is long
names = Names()
for line in sys.stdin.read().splitlines()[1:]:
    command, text = line.split()
    if command == "add":
        names.add(text)
    elif command == "remove":
        names.remove(text)
    else:
        print(names.count(text))
`,
    java: raw`import java.io.*;
import java.util.*;

class Names {
  void add(String name) {
    // Write your answer here
  }

  void remove(String name) {
    // Write your answer here
  }

  int count(String start) {
    // Write your answer here
    return -1;
  }
}

class Main {
  public static void main(String[] args) throws IOException {
    // Faster than a Scanner when the list is long
    BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
    Names names = new Names();
    StringBuilder out = new StringBuilder();
    for (int left = Integer.parseInt(in.readLine().trim()); left > 0; left--) {
      String[] parts = in.readLine().split(" ");
      if (parts[0].equals("add")) names.add(parts[1]);
      else if (parts[0].equals("remove")) names.remove(parts[1]);
      else out.append(names.count(parts[1])).append('\n');
    }
    System.out.print(out);
  }
}
`,
    c: raw`#include <stdio.h>
#include <string.h>

void add(const char *name) {
  // Write your answer here
}

void take_away(const char *name) {
  // Write your answer here
}

int count(const char *start) {
  // Write your answer here
  return -1;
}

int main(void) {
  int left;
  char command[7], text[21];
  scanf("%d", &left);
  while (left-- > 0) {
    scanf("%6s %20s", command, text);
    if (strcmp(command, "add") == 0) add(text);
    else if (strcmp(command, "remove") == 0) take_away(text);
    else printf("%d\n", count(text));
  }
}
`,
    cpp: raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Names {
  void add(const string &name) {
    // Write your answer here
  }

  void remove(const string &name) {
    // Write your answer here
  }

  int count(const string &start) {
    // Write your answer here
    return -1;
  }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int left;
  string command, text;
  Names names;
  cin >> left;
  while (left-- > 0) {
    cin >> command >> text;
    if (command == "add") names.add(text);
    else if (command == "remove") names.remove(text);
    else cout << names.count(text) << "\n";
  }
}
`,
  },
  examples: [
    {
      case: ["add lamp", "add lampshade", "add ladder", "count la", "count lamp", "count table"],
      explanation: "All three names start with `la`. Two of them start with `lamp`, and none with `table`.",
    },
    {
      case: ["add lampshade", "remove lamp", "count lamp", "add lamp", "add lamp", "count lamp", "remove lampshade", "count lamp"],
      explanation: "There is no `lamp` to remove at first, so `lampshade` still counts. Adding `lamp` twice counts only once. At the end, `lamp` is the only name.",
    },
  ],
  hidden: (random) => [
    ["count q"],
    ["add z", "count z", "count zz", "remove z", "count z", "remove z", "count z", "add z", "count z"],
    ["add chairs", "count chair", "count chairs", "count chairss", "count hair", "remove chair", "count c", "add chair", "remove chairs", "count chair", "count chairs"],
    ["add tea", "add teapot", "remove tea", "remove tea", "count te", "add tea", "remove teapot", "count tea", "count teap", "remove tea", "count t"],
    ["add aaaaaaaaaaaaaaaaaaaa", "add aaaaaaaaaaaaaaaaaaab", "add a", "count aaaaaaaaaaaaaaaaaaa", "count aaaaaaaaaaaaaaaaaaaa", "count a", "count b"],
    // Few letters and short names, so that many names are there already or are the start of others.
    fewLetters(random, 300, 3),
    fewLetters(random, 3_000, 5),
    fewLetters(random, 15_000, 8),
    manyFit(random),
    manyNames(random),
  ],
  write: (commands) => `${commands.length}\n${commands.join("\n")}\n`,
  solve(commands) {
    // A count for each start in a map, which is another way than in the hints.
    const names = new Set<string>();
    const counts = new Map<string, number>();
    const change = (name: string, by: number) => {
      for (let length = 1; length <= name.length; length++) {
        const start = name.slice(0, length);
        counts.set(start, (counts.get(start) ?? 0) + by);
      }
    };
    let output = "";
    for (const command of commands) {
      const [kind, text = ""] = command.split(" ");
      if (kind === "count") output += `${counts.get(text) ?? 0}\n`;
      else if (kind === "add" && !names.has(text)) {
        names.add(text);
        change(text, 1);
      } else if (kind === "remove" && names.delete(text)) change(text, -1);
    }
    return output;
  },
});

function word(random: Random, length: number, letters: string): string {
  return Array.from({ length }, () => letters[random.between(0, letters.length - 1)]).join("");
}

function fewLetters(random: Random, count: number, longest: number): Command[] {
  return Array.from({ length: count }, (): Command => {
    const kind = (["add", "add", "remove", "count"] as const)[random.between(0, 3)]!;
    return `${kind} ${word(random, random.between(1, longest), "abc")}`;
  });
}

/** Names that all begin with the same letters, so comparing them one by one takes long. */
function alikeNames(random: Random, count: number, sameLetters: number): { stem: string; names: string[] } {
  const stem = word(random, sameLetters, "abcdefghijklmnopqrstuvwxyz");
  const names = new Set<string>();
  while (names.size < count) names.add(stem + word(random, random.between(4, 6), "abcdefghijklmnopqrst"));
  return { stem, names: [...names] };
}

/** Each question is about a few of 70,000 names. */
function manyNames(random: Random): Command[] {
  const { stem, names } = alikeNames(random, 70_000, 8);
  const commands: Command[] = names.map((name): Command => `add ${name}`);
  let counts = 0;
  while (commands.length < 99_999) {
    const name = names[random.between(0, names.length - 1)]!;
    if (counts < 13_900 && random.between(1, 2) === 1) {
      commands.push(`count ${name.slice(0, random.between(10, 11))}`);
      counts++;
    } else commands.push(`${random.between(1, 3) === 1 ? "remove" : "add"} ${name}`);
  }
  return [...commands, `count ${stem.slice(0, 7)}`];
}

/** Each question is about nearly all names, so walking over the ones that fit takes long too. */
function manyFit(random: Random): Command[] {
  const { stem, names } = alikeNames(random, 70_000, 4);
  const counts = Array.from({ length: 7_000 }, (): Command => `count ${stem.slice(0, random.between(1, 4))}`);
  return [...names.map((name): Command => `add ${name}`), ...counts];
}
