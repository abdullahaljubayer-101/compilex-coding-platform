import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

interface GiftCard {
  prices: number[];
  target: number;
}

const raw = String.raw;

export const twoSum = defineProblem<GiftCard>({
  slug: "two-sum",
  title: "Two Sum",
  category: "algorithms",
  difficulty: "easy",
  minutes: 15,
  tags: ["arrays", "searching"],
  summary: "Spend a gift card on exactly two items, without a rest.",
  statement: [
    "You have a gift card and a list of prices. You want to buy two different items that together cost exactly as much as the card is worth.",
    "Find the positions of these two items in the list. The first item has the position 1.",
    "Two different items can have the same price. But you cannot buy the same item twice.",
  ],
  given: [
    "The first line holds two whole numbers: `n`, the number of items, and `target`, the value of the card.",
    "The second line holds the `n` prices with spaces between them.",
  ],
  wanted: ["Print the two positions with a space between them, the smaller one first."],
  limits: [
    "There are 2 to 200,000 items.",
    "Each price is between 1 and 1,000,000,000.",
    "There is always exactly one right pair.",
    "Comparing every item with every other one is too slow for the longest lists.",
  ],
  hints: [
    "Start with two loops that try every pair. That gives right answers, and you see how the input and the output work.",
    "Now look at one price only. Which other price do you need to reach the target? You can calculate it, so you do not have to search for it.",
    "Walk through the list once and remember each price with its position, for example in a map. Before you store a price, look whether the one that you need is there already.",
    "C has no map. There you can sort the items by price, keep their old positions, and move two pointers from both ends towards each other.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const [first, second] = require("fs").readFileSync(0, "utf8").split("\n");
const target = Number(first.split(" ")[1]);
const prices = second.trim().split(" ").map(Number);

function findPair(prices, target) {
  // Write your answer here
  return [0, 0];
}

console.log(findPair(prices, target).join(" "));
`,
    python: raw`def find_pair(prices, target):
    # Write your answer here
    return 0, 0


n, target = map(int, input().split())
prices = list(map(int, input().split()))
print(*find_pair(prices, target))
`,
    java: raw`import java.io.*;
import java.util.*;

class Main {
  static int[] findPair(int[] prices, int target) {
    // Write your answer here
    return new int[] {0, 0};
  }

  public static void main(String[] args) throws IOException {
    // Faster than a Scanner when the list is long
    StreamTokenizer in = new StreamTokenizer(new BufferedInputStream(System.in));
    in.nextToken();
    int[] prices = new int[(int) in.nval];
    in.nextToken();
    int target = (int) in.nval;
    for (int i = 0; i < prices.length; i++) {
      in.nextToken();
      prices[i] = (int) in.nval;
    }
    int[] pair = findPair(prices, target);
    System.out.println(pair[0] + " " + pair[1]);
  }
}
`,
    c: raw`#include <stdio.h>
#include <stdlib.h>

static int prices[200000];

// Put the two positions into *first and *second
void find_pair(int n, const int prices[], int target, int *first, int *second) {
  // Write your answer here
  *first = 0;
  *second = 0;
}

int main(void) {
  int n, target, first, second;
  scanf("%d %d", &n, &target);
  for (int i = 0; i < n; i++) scanf("%d", &prices[i]);
  find_pair(n, prices, target, &first, &second);
  printf("%d %d\n", first, second);
}
`,
    cpp: raw`#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

pair<int, int> findPair(const vector<int>& prices, int target) {
  // Write your answer here
  return {0, 0};
}

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, target;
  cin >> n >> target;
  vector<int> prices(n);
  for (int& price : prices) cin >> price;
  auto [first, second] = findPair(prices, target);
  cout << first << " " << second << endl;
}
`,
  },
  examples: [
    { case: { prices: [12, 30, 8, 45, 22], target: 30 }, explanation: "The items 3 and 5 cost 8 and 22, which makes 30. Item 2 costs 30 alone, but you need two items." },
    { case: { prices: [15, 40, 15], target: 30 }, explanation: "The items 1 and 3 have the same price. They are still two different items." },
    { case: { prices: [50, 20, 70, 30], target: 100 }, explanation: "The items 3 and 4 cost 70 and 30. Item 1 costs 50, but you cannot buy it twice." },
  ],
  hidden: (random) => [
    { prices: [1, 1], target: 2 },
    { prices: [999_999_999, 1_000_000_000], target: 1_999_999_999 },
    twins(random),
    trap(random),
    list(random, 10, 50),
    list(random, 60, 200),
    list(random, 1_000, 1_000_000_000),
    list(random, 5_000, 90_000),
    // The pair is at the end, so nobody finds it early by luck.
    atTheEnd(list(random, 200_000, 9_999)),
  ],
  write: ({ prices, target }) => `${prices.length} ${target}\n${prices.join(" ")}\n`,
  solve({ prices, target }) {
    const positions = new Map<number, number>();
    for (const [index, price] of prices.entries()) {
      const other = positions.get(target - price);
      if (other !== undefined) return `${other} ${index + 1}\n`;
      positions.set(price, index + 1);
    }
    throw new Error("There must be a pair");
  },
});

/** A list with exactly one right pair: no other price has its partner in the list. */
function list(random: Random, count: number, most: number): GiftCard {
  const pair = [random.between(1, most), random.between(1, most)] as const;
  const target = pair[0] + pair[1];
  const used = new Set<number>(pair);
  const others: number[] = [];
  while (others.length < count - 2) {
    const price = random.between(1, most);
    if (used.has(target - price) || pair.includes(price)) continue;
    used.add(price);
    others.push(price);
  }
  return { prices: random.shuffle([...pair, ...others]), target };
}

/** The right pair has the same price twice, far away from each other. */
function twins(random: Random): GiftCard {
  const price = random.between(100, 200);
  const others = Array.from({ length: 6 }, () => random.between(1, 99));
  return { prices: [others[0]!, price, ...others.slice(1), price], target: price * 2 };
}

/** The first item costs half of the target, and there is no second one like it. */
function trap(random: Random): GiftCard {
  const half = random.between(200, 300);
  const less = random.between(1, 90);
  return { prices: [half, half - less, half + 91, half + less], target: half * 2 };
}

function atTheEnd({ prices, target }: GiftCard): GiftCard {
  const seen = new Map<number, number>();
  const second = prices.findIndex((price, index) => {
    if (seen.has(target - price)) return true;
    seen.set(price, index);
    return false;
  });
  const pair = [prices[seen.get(target - prices[second]!)!]!, prices[second]!];
  const others = prices.filter((price) => !pair.includes(price));
  return { prices: [...others, ...pair], target };
}
