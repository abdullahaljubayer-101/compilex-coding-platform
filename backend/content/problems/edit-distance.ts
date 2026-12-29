import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

interface Order {
  /** The prices for adding, removing and replacing a letter. */
  prices: [add: number, remove: number, replace: number];
  from: string;
  to: string;
}

const raw = String.raw;

export const editDistance = defineProblem<Order>({
  slug: "text-edit-distance",
  title: "Text Edit Distance",
  category: "algorithms",
  difficulty: "hard",
  minutes: 60,
  tags: ["dynamic programming", "text"],
  summary: "Turn one sign into another one for as little money as possible.",
  statement: [
    "A workshop repairs old shop signs with letters made of metal. A customer wants to turn the old word into a new one. There are three kinds of work, and each has its price:",
    "- add one letter, at any place",
    "- remove one letter",
    "- replace one letter by another one, at the same place",
    "A letter that stays costs nothing, also when it moves a little to the left or to the right. But two letters can never change their order.",
    "Find the lowest price for the whole order. The prices are different each time. Sometimes replacing a letter costs more than removing it and adding another one.",
  ],
  given: [
    "The first line holds three whole numbers: the prices for adding, removing and replacing a letter.",
    "The second line holds the old word, and the third line holds the new one.",
  ],
  wanted: ["Print the lowest price."],
  limits: [
    "Each word has 1 to 1,000 small letters from a to z.",
    "Each price is between 1 and 100.",
    "Trying every way to do the work is too slow, already for words with 15 letters.",
  ],
  hints: [
    "Look only at the last letter of both words. If it is the same, it stays, and the rest is a smaller question of the same kind.",
    "If the last letters are different, there are three choices: remove the last old letter, add the last new letter, or replace one by the other. After each of them, a smaller question is left.",
    "A smaller question is always: what does it cost to turn the first `i` letters of the old word into the first `j` letters of the new one? There are only 1,001 * 1,001 of these questions.",
    "Put the answers into a table with a row for each `i` and a column for each `j`. Turning `i` letters into none costs `i` times the price for removing. Turning none into `j` letters costs `j` times the price for adding.",
    "Then fill the table row by row. Each field needs only the one above, the one on the left, and the one between them.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const [prices, from, to] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const [add, remove, replace] = prices.split(" ").map(Number);

function lowestPrice(from, to, add, remove, replace) {
  // Write your answer here
  return -1;
}

console.log(lowestPrice(from, to, add, remove, replace));
`,
    python: raw`def lowest_price(old, new, add, remove, replace):
    # Write your answer here
    return -1


add, remove, replace = map(int, input().split())
old = input()
new = input()
print(lowest_price(old, new, add, remove, replace))
`,
    java: raw`import java.util.*;

class Main {
  static int lowestPrice(String from, String to, int add, int remove, int replace) {
    // Write your answer here
    return -1;
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    int add = in.nextInt(), remove = in.nextInt(), replace = in.nextInt();
    String from = in.next(), to = in.next();
    System.out.println(lowestPrice(from, to, add, remove, replace));
  }
}
`,
    c: raw`#include <stdio.h>
#include <string.h>

int lowest_price(const char *from, const char *to, int add, int remove, int replace) {
  // Write your answer here
  return -1;
}

int main(void) {
  static char from[1001], to[1001];
  int add, remove, replace;
  scanf("%d %d %d %1000s %1000s", &add, &remove, &replace, from, to);
  printf("%d\n", lowest_price(from, to, add, remove, replace));
}
`,
    cpp: raw`#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int lowestPrice(const string& from, const string& to, int add, int remove, int replace) {
  // Write your answer here
  return -1;
}

int main() {
  int add, remove, replace;
  string from, to;
  cin >> add >> remove >> replace >> from >> to;
  cout << lowestPrice(from, to, add, remove, replace) << endl;
}
`,
  },
  examples: [
    { case: { prices: [5, 3, 4], from: "bakery", to: "bakes" }, explanation: "Replace r by s for 4, and remove y for 3." },
    { case: { prices: [2, 1, 9], from: "cat", to: "cut" }, explanation: "Replacing a by u would cost 9. Removing a and adding u costs only 1 + 2 = 3." },
    { case: { prices: [6, 2, 5], from: "at", to: "ta" }, explanation: "The letters cannot change places. So t stays, a is removed for 2, and an a is added behind it for 6. Replacing both would cost 10." },
  ],
  hidden: (random) => [
    { prices: [7, 8, 9], from: "x", to: "x" },
    { prices: [7, 8, 9], from: "x", to: "y" },
    { prices: [1, 50, 90], from: "ab", to: "zzabzz" },
    { prices: [50, 1, 90], from: "zzabzz", to: "ab" },
    { prices: [3, 3, 7], from: "garden", to: "danger" },
    { prices: [10, 10, 1], from: "aaaaa", to: "bbbbbbb" },
    order(random, 9, 7, 4, [4, 9, 6]),
    // Two long words with little in common, so there are far too many ways to try them all.
    order(random, 26, 26, 26, [10, 12, 15]),
    order(random, 300, 180, 5, [20, 30, 45]),
    order(random, 1_000, 1_000, 3, [31, 27, 100]),
    order(random, 1_000, 990, 26, [100, 99, 98]),
    repaired(random, 990),
  ],
  write: ({ prices, from, to }) => `${prices.join(" ")}\n${from}\n${to}\n`,
  solve({ prices: [add, remove, replace], from, to }) {
    let row = Array.from({ length: to.length + 1 }, (_, count) => count * add);
    for (const old of from) {
      const next = [row[0]! + remove];
      for (const [index, wanted] of [...to].entries()) {
        const change = row[index]! + (old === wanted ? 0 : replace);
        next.push(Math.min(change, row[index + 1]! + remove, next[index]! + add));
      }
      row = next;
    }
    return `${row.at(-1)!}\n`;
  },
});

const word = (random: Random, length: number, letters: number) =>
  Array.from({ length }, () => "abcdefghijklmnopqrstuvwxyz"[random.between(0, letters - 1)]).join("");

/** With few different letters, many of them can stay. */
const order = (random: Random, from: number, to: number, letters: number, prices: Order["prices"]): Order => ({
  prices,
  from: word(random, from, letters),
  to: word(random, to, letters),
});

/** The same long word with only a few changes. */
function repaired(random: Random, length: number): Order {
  const from = word(random, length, 26);
  const to = [...from].map((letter) => {
    const kind = random.between(1, 60);
    return kind === 1 ? "" : kind === 2 ? "q" : kind === 3 ? `${letter}w` : letter;
  });
  return { prices: [13, 17, 19], from, to: to.join("").slice(0, 1_000) };
}
