import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `add ${number}` | "show";
interface Contest {
  places: number;
  commands: Command[];
}

const raw = String.raw;

export const topKNumbers = defineProblem<Contest>({
  slug: "top-k-numbers",
  title: "Top K Numbers",
  category: "data_structures",
  difficulty: "medium",
  minutes: 40,
  tags: ["heaps", "sorting", "speed"],
  summary: "Tell the players at any time which score they have to beat.",
  statement: [
    "In an online contest, only the best `k` scores reach the final. New scores come in all the time, and a screen shows which score is the last one that is still good enough. That is the score at place `k` when all scores so far are sorted, the highest first.",
    "Follow these commands:",
    "- `add 70` adds the score 70.",
    "- `show` prints the score at place `k`. As long as there are fewer than `k` scores, it prints `free`, because there are still free places.",
    "Equal scores take a place each. With the scores 90, 90 and 70, place 2 has 90 and place 3 has 70.",
  ],
  given: ["The first line holds two whole numbers: `n`, the number of commands, and `k`.", "Each of the next `n` lines holds one command."],
  wanted: ["Print one line for each `show`."],
  limits: [
    "There are 1 to 100,000 commands. 1 to 4,000 of them are `show`.",
    "`k` is between 1 and 20,000, and each score is between 0 and 1,000,000.",
    "Sorting all scores again for each `show` is too slow for the longest lists.",
  ],
  hints: [
    "A score that is not among the best `k` now can never come back, because scores are only added. So you can forget it.",
    "Keep only the best `k` scores. The answer to `show` is always the smallest of them.",
    "So you need a box from which you can quickly take the smallest number. This is what a heap does: `heapq` in Python, `PriorityQueue` in Java and `priority_queue` in C++.",
    "For each new score: put it into the heap. If the heap now has more than `k` numbers, take the smallest one out.",
    "JavaScript and C have no heap. You can build one in an array: the children of place `i` are at `2 * i + 1` and `2 * i + 2`, and no child is smaller than its parent. A new number starts at the end and moves up. After taking out the first one, the last one goes to the front and moves down.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class BestScores {
  constructor(k) {
    this.k = k;
    this.scores = [];
  }

  add(score) {
    // Write your answer here
  }

  // Return the score at place k, or null when there are fewer scores
  show() {
    // Write your answer here
    return null;
  }
}

const [first, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const best = new BestScores(Number(first.split(" ")[1]));
const output = [];
for (const line of lines) {
  if (line === "show") output.push(best.show() ?? "free");
  else best.add(Number(line.slice(4)));
}
console.log(output.join("\n"));
`,
    python: raw`import heapq
import sys


class BestScores:
    def __init__(self, k):
        self.k = k
        self.scores = []

    def add(self, score):
        pass  # Write your answer here

    # Return the score at place k, or None when there are fewer scores
    def show(self):
        pass  # Write your answer here


# Faster than input() when the list is long
first, *lines = sys.stdin.read().splitlines()
best = BestScores(int(first.split()[1]))
for line in lines:
    if line == "show":
        score = best.show()
        print("free" if score is None else score)
    else:
        best.add(int(line[4:]))
`,
    java: raw`import java.io.*;
import java.util.*;

class BestScores {
  final int k;

  BestScores(int k) {
    this.k = k;
  }

  void add(int score) {
    // Write your answer here
  }

  // Return the score at place k, or null when there are fewer scores
  Integer show() {
    // Write your answer here
    return null;
  }
}

class Main {
  public static void main(String[] args) throws IOException {
    // Faster than a Scanner when the list is long
    BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
    String[] first = in.readLine().split(" ");
    BestScores best = new BestScores(Integer.parseInt(first[1]));
    StringBuilder output = new StringBuilder();
    for (int left = Integer.parseInt(first[0]); left > 0; left--) {
      String line = in.readLine();
      if (!line.equals("show")) {
        best.add(Integer.parseInt(line.substring(4)));
        continue;
      }
      Integer score = best.show();
      output.append(score == null ? "free" : score).append("\n");
    }
    System.out.print(output);
  }
}
`,
    c: raw`#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int k;

void add(int score) {
  // Write your answer here
}

// Return the score at place k, or -1 when there are fewer scores
int show(void) {
  // Write your answer here
  return -1;
}

int main(void) {
  int left, score;
  char command[5];
  scanf("%d %d", &left, &k);
  while (left-- > 0) {
    scanf("%4s", command);
    if (strcmp(command, "add") == 0) {
      scanf("%d", &score);
      add(score);
      continue;
    }
    score = show();
    if (score < 0) printf("free\n");
    else printf("%d\n", score);
  }
}
`,
    cpp: raw`#include <algorithm>
#include <functional>
#include <iostream>
#include <queue>
#include <string>
#include <vector>
using namespace std;

struct BestScores {
  size_t k;

  void add(int score) {
    // Write your answer here
  }

  // Return the score at place k, or -1 when there are fewer scores
  int show() {
    // Write your answer here
    return -1;
  }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int left, score;
  string command;
  BestScores best;
  cin >> left >> best.k;
  while (left-- > 0) {
    cin >> command;
    if (command == "add") {
      cin >> score;
      best.add(score);
      continue;
    }
    score = best.show();
    if (score < 0) cout << "free\n";
    else cout << score << "\n";
  }
}
`,
  },
  examples: [
    { case: { places: 2, commands: ["add 50", "show", "add 80", "show", "add 70", "show"] }, explanation: "With one score, a place is still free. Then 50 is at place 2, until 70 pushes it out." },
    { case: { places: 3, commands: ["add 90", "add 70", "add 90", "show", "add 90", "show"] }, explanation: "Equal scores take a place each. After the third 90, all three places have 90." },
    { case: { places: 1, commands: ["add 30", "add 10", "show", "add 45", "show"] }, explanation: "Only the best score counts here." },
  ],
  hidden: (random) => [
    { places: 1, commands: ["show"] },
    { places: 2, commands: ["add 0", "add 0", "show", "add 0", "show", "add 1", "show"] },
    { places: 3, commands: ["add 5", "add 4", "add 3", "add 2", "show", "add 1", "show", "add 6", "show", "add 7", "show", "add 8", "show"] },
    contest(random, 50, 5, 3, 20),
    contest(random, 500, 40, 4, 300),
    contest(random, 3_000, 1_000, 5, 1_000_000),
    rising(20_000, 400),
    contest(random, 100_000, 20_000, 27, 1_000_000),
  ],
  write: ({ places, commands }) => `${commands.length} ${places}\n${commands.join("\n")}\n`,
  solve({ places, commands }) {
    // Always sorted, the highest first. A new score finds its place by cutting the list in half again and again.
    const best: number[] = [];
    const lines: (string | number)[] = [];
    for (const command of commands) {
      if (command === "show") {
        lines.push(best[places - 1] ?? "free");
        continue;
      }
      const score = Number(command.slice(4));
      let [from, to] = [0, best.length];
      while (from < to) {
        const middle = (from + to) >> 1;
        if (best[middle]! >= score) from = middle + 1;
        else to = middle;
      }
      best.splice(from, 0, score);
      if (best.length > places) best.pop();
    }
    return `${lines.join("\n")}\n`;
  },
});

/** One of so many commands is a `show`, and the last one too. */
function contest(random: Random, count: number, places: number, oneIn: number, most: number): Contest {
  const commands = Array.from({ length: count }, (_, index): Command =>
    random.between(1, oneIn) === 1 || index === count - 1 ? "show" : `add ${random.between(0, most)}`,
  );
  return { places, commands };
}

/** Every score is better than all before, so each of them pushes another one out. */
const rising = (count: number, places: number): Contest => ({
  places,
  commands: Array.from({ length: count }, (_, index): Command => (index % 100 === 99 ? "show" : `add ${index * 3}`)),
});
