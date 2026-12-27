import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

const raw = String.raw;

export const threeSum = defineProblem<number[]>({
  slug: "three-sum",
  title: "Three Sum",
  category: "algorithms",
  difficulty: "medium",
  minutes: 35,
  tags: ["arrays", "sorting", "searching"],
  summary: "Count the different groups of three cards that add up to zero.",
  statement: [
    "In a card game, each card has a number that can be negative, zero or positive. Three cards score when their numbers add up to exactly 0.",
    "Count how many different scoring groups you can make from your cards.",
    "Two groups are the same when they hold the same three numbers. The order does not matter, and it does not matter which of two equal cards you take. But you can use each card only once in a group.",
  ],
  given: ["The first line holds `n`, the number of cards.", "The second line holds the `n` numbers with spaces between them."],
  wanted: ["Print how many different groups there are. Print 0 when there is none."],
  limits: [
    "There are 3 to 5,000 cards.",
    "Each number is between -100,000 and 100,000.",
    "Trying every group of three cards is too slow for the longest lists.",
  ],
  hints: [
    "Sort the numbers first. Then equal numbers stand next to each other, and it is easy to skip the ones that you had already.",
    "Take one number as the smallest of the group. The other two must add up to its opposite. That is almost the problem Two Sum.",
    "In a sorted list, put one pointer right after the first number and one at the end. If the sum is too small, move the left pointer. If it is too big, move the right one.",
    "After a hit, move both pointers past all equal numbers. Do the same for the first number of the group.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const [, second] = require("fs").readFileSync(0, "utf8").split("\n");
const cards = second.trim().split(" ").map(Number);

function countGroups(cards) {
  // Write your answer here
  return -1;
}

console.log(countGroups(cards));
`,
    python: raw`def count_groups(cards):
    # Write your answer here
    return -1


n = int(input())
cards = list(map(int, input().split()))
print(count_groups(cards))
`,
    java: raw`import java.util.*;

class Main {
  static int countGroups(int[] cards) {
    // Write your answer here
    return -1;
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    int[] cards = new int[in.nextInt()];
    for (int i = 0; i < cards.length; i++) cards[i] = in.nextInt();
    System.out.println(countGroups(cards));
  }
}
`,
    c: raw`#include <stdio.h>
#include <stdlib.h>

int count_groups(int n, int cards[]) {
  // Write your answer here
  return -1;
}

int main(void) {
  int n, cards[5000];
  scanf("%d", &n);
  for (int i = 0; i < n; i++) scanf("%d", &cards[i]);
  printf("%d\n", count_groups(n, cards));
}
`,
    cpp: raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int countGroups(vector<int> cards) {
  // Write your answer here
  return -1;
}

int main() {
  int n;
  cin >> n;
  vector<int> cards(n);
  for (int& card : cards) cin >> card;
  cout << countGroups(cards) << endl;
}
`,
  },
  examples: [
    { case: [4, -1, -3, 0, 1, -1], explanation: "The groups are (-3, -1, 4) and (-1, 0, 1). There are two cards with -1, but they do not make more groups." },
    { case: [0, 0, 0, 0], explanation: "Every group is (0, 0, 0), so there is only one." },
    { case: [5, -2, -1], explanation: "The only group adds up to 2 and not to 0." },
  ],
  hidden: (random) => [
    [-7, 3, 4],
    [0, 0, 9],
    [6, 6, -12, 6, -12],
    cards(random, 12, 4),
    cards(random, 40, 15),
    cards(random, 200, 60),
    // Only positive numbers, so there is no group at all.
    cards(random, 300, 500).map((card) => Math.abs(card) + 1),
    cards(random, 1_500, 100_000),
    cards(random, 5_000, 100_000),
  ],
  write: (all) => `${all.length}\n${all.join(" ")}\n`,
  solve(all) {
    const sorted = all.toSorted((a, b) => a - b);
    let count = 0;
    for (let first = 0; first < sorted.length; first++) {
      if (first > 0 && sorted[first] === sorted[first - 1]) continue;
      for (let left = first + 1, right = sorted.length - 1; left < right; ) {
        const sum = sorted[first]! + sorted[left]! + sorted[right]!;
        if (sum === 0) {
          count += 1;
          while (left < right && sorted[left] === sorted[left + 1]) left += 1;
        }
        if (sum <= 0) left += 1;
        else right -= 1;
      }
    }
    return `${count}\n`;
  },
});

const cards = (random: Random, count: number, most: number) => Array.from({ length: count }, () => random.between(-most, most));
