import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

interface Machine {
  coins: number[];
  amount: number;
}

const raw = String.raw;

export const coinChange = defineProblem<Machine>({
  slug: "coin-change",
  title: "Coin Change",
  category: "algorithms",
  difficulty: "medium",
  minutes: 40,
  tags: ["dynamic programming", "numbers"],
  summary: "Give change with as few coins as possible, in a country with strange coins.",
  statement: [
    "A ticket machine gives change. It should use as few coins as possible, because it takes time to fill it again. It has more than enough of each kind of coin.",
    "You know which coins exist and how much must be paid out. Find the smallest number of coins that together make exactly this amount.",
    "The coins are different in each country, and some are strange. With the coins 1, 5 and 8, the amount 10 needs two coins: 5 and 5. Whoever takes the biggest coin first needs three.",
    "Sometimes it is not possible at all, for example 7 with only the coins 2 and 4.",
  ],
  given: ["The first line holds two whole numbers: `n`, the number of different coins, and `amount`.", "The second line holds the values of the `n` coins with spaces between them."],
  wanted: ["Print the smallest number of coins, or `impossible`."],
  limits: [
    "There are 1 to 12 different coins, in no special order.",
    "Each coin is worth 1 to 10,000, and the amount is between 0 and 10,000. The amount 0 needs 0 coins.",
    "Trying every way to pay is too slow for big amounts.",
  ],
  hints: [
    "Imagine that you know the last coin that you hand out. Then the rest is a smaller amount, and the same question again.",
    "The best answer for an amount is 1 more than the best answer for the amount without the last coin. Try each coin as the last one, and take the best.",
    "The same smaller amounts come back again and again. So calculate each of them only once, and write it down.",
    "Fill a list from the amount 0 up to the wanted one. When you get to an amount, all smaller ones are ready. That is also safer than a function that calls itself, because 10,000 calls inside each other can be too many.",
    "Use a very big number for amounts that are not possible. But be careful: the biggest possible `int` plus 1 becomes negative.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const [first, second] = require("fs").readFileSync(0, "utf8").split("\n");
const amount = Number(first.split(" ")[1]);
const coins = second.trim().split(" ").map(Number);

// Return the smallest number of coins, or -1 when it is impossible
function countCoins(coins, amount) {
  // Write your answer here
  return -1;
}

const count = countCoins(coins, amount);
console.log(count < 0 ? "impossible" : count);
`,
    python: raw`# Return the smallest number of coins, or -1 when it is impossible
def count_coins(coins, amount):
    # Write your answer here
    return -1


_, amount = map(int, input().split())
coins = list(map(int, input().split()))
count = count_coins(coins, amount)
print("impossible" if count < 0 else count)
`,
    java: raw`import java.util.*;

class Main {
  // Return the smallest number of coins, or -1 when it is impossible
  static int countCoins(int[] coins, int amount) {
    // Write your answer here
    return -1;
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    int[] coins = new int[in.nextInt()];
    int amount = in.nextInt();
    for (int i = 0; i < coins.length; i++) coins[i] = in.nextInt();
    int count = countCoins(coins, amount);
    System.out.println(count < 0 ? "impossible" : "" + count);
  }
}
`,
    c: raw`#include <stdio.h>

// Return the smallest number of coins, or -1 when it is impossible
int count_coins(int n, const int coins[], int amount) {
  // Write your answer here
  return -1;
}

int main(void) {
  int n, amount, coins[12];
  scanf("%d %d", &n, &amount);
  for (int i = 0; i < n; i++) scanf("%d", &coins[i]);
  int count = count_coins(n, coins, amount);
  if (count < 0) printf("impossible\n");
  else printf("%d\n", count);
}
`,
    cpp: raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

// Return the smallest number of coins, or -1 when it is impossible
int countCoins(const vector<int>& coins, int amount) {
  // Write your answer here
  return -1;
}

int main() {
  int n, amount;
  cin >> n >> amount;
  vector<int> coins(n);
  for (int& coin : coins) cin >> coin;
  int count = countCoins(coins, amount);
  if (count < 0) cout << "impossible" << endl;
  else cout << count << endl;
}
`,
  },
  examples: [
    { case: { coins: [1, 5, 8], amount: 10 }, explanation: "5 and 5. With 8 first, it would be 8, 1 and 1." },
    { case: { coins: [4, 2], amount: 7 }, explanation: "With these coins, only even amounts are possible." },
    { case: { coins: [20, 50, 10], amount: 80 }, explanation: "50, 20 and 10." },
  ],
  hidden: (random) => [
    { coins: [3], amount: 0 },
    { coins: [9, 7], amount: 5 },
    { coins: [6, 9, 20], amount: 43 },
    { coins: [1, 7, 10], amount: 14 },
    { coins: [4, 9], amount: 21 },
    machine(random, 4, 1, 12, 40),
    { coins: [186, 419, 83, 408], amount: 6_249 },
    // All coins are even and the amount is not. The big coins look as if it could work.
    { coins: [2, 6, 1_000, 5_000, 38, 44], amount: 9_999 },
    machine(random, 12, 15, 400, 9_973),
    machine(random, 12, 11, 90, 10_000),
    { coins: [1], amount: 10_000 },
  ],
  write: ({ coins, amount }) => `${coins.length} ${amount}\n${coins.join(" ")}\n`,
  solve({ coins, amount }) {
    const best = [0];
    for (let sum = 1; sum <= amount; sum++) best.push(1 + Math.min(...coins.map((coin) => (coin <= sum ? best[sum - coin]! : Infinity))));
    return `${best[amount] === Infinity ? "impossible" : best[amount]}\n`;
  },
});

function machine(random: Random, count: number, least: number, most: number, amount: number): Machine {
  const values = Array.from({ length: most - least + 1 }, (_, index) => least + index);
  return { coins: random.shuffle(values).slice(0, count), amount };
}
