import { coinChange } from "../../../content/problems/coin-change.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const answer = (language: Answer["language"], body: string, ...more: [string, string][]) => {
  const [indent, comment, end] = language === "python" ? ["    ", "#", ""] : [language === "java" ? "    " : "  ", "//", ";"];
  return complete(coinChange, language, [`${indent}${comment} Write your answer here\n${indent}return -1${end}`, body], ...more);
};

/** Java, C and C++ write this part in the same way. */
const table = (n: string) => `for (int sum = 1; sum <= amount; sum++) {
    best[sum] = 1000000;
    for (int i = 0; i < ${n}; i++)
      if (coins[i] <= sum && best[sum - coins[i]] + 1 < best[sum]) best[sum] = best[sum - coins[i]] + 1;
  }
  return best[amount] < 1000000 ? best[amount] : -1;`;

const python = `    best = [0]
    for total in range(1, amount + 1):
        best.append(min((best[total - coin] + 1 for coin in coins if coin <= total), default=10**6))
    return best[amount] if best[amount] < 10**6 else -1`;

const everyWay = (n: string, name: string, given: string) => `  if (amount == 0) return 0;
  int best = -1;
  for (int i = 0; i < ${n}; i++) {
    if (coins[i] > amount) continue;
    int rest = ${name}(${given}, amount - coins[i]);
    if (rest >= 0 && (best < 0 || rest + 1 < best)) best = rest + 1;
  }
  return best;`;

export const coinChangeAnswers: Answers = {
  right: [
    answer("javascript", `  const best = new Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (const coin of coins)
    for (let sum = coin; sum <= amount; sum++) best[sum] = Math.min(best[sum], best[sum - coin] + 1);
  return best[amount] === Infinity ? -1 : best[amount];`),
    answer("python", python),
    answer("java", `    int[] best = new int[amount + 1];
  ${table("coins.length")}`),
    answer("c", `  static int best[10001];
  ${table("n")}`),
    answer("cpp", `  vector<int> best(amount + 1);
  ${table("(int)coins.size()")}`),
  ],
  wrong: [
    { mistake: "takes the biggest coin first", ...answer("python", `    count = 0
    for coin in sorted(coins, reverse=True):
        count += amount // coin
        amount %= coin
    return count if amount == 0 else -1`) },
    { mistake: "uses each coin only once", ...answer("javascript", `  const best = new Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (const coin of coins)
    for (let sum = amount; sum >= coin; sum--) best[sum] = Math.min(best[sum], best[sum - coin] + 1);
  return best[amount] === Infinity ? -1 : best[amount];`) },
    { mistake: "adds 1 to the biggest int", ...answer("java", `    int[] best = new int[amount + 1];
    for (int sum = 1; sum <= amount; sum++) {
      best[sum] = Integer.MAX_VALUE;
      for (int coin : coins) if (coin <= sum) best[sum] = Math.min(best[sum], best[sum - coin] + 1);
    }
    return best[amount] == Integer.MAX_VALUE ? -1 : best[amount];`) },
    { mistake: "forgets that 0 needs no coin", ...answer("python", `    if amount < min(coins):
        return -1
${python}`) },
    { mistake: "counts the ways and not the coins", ...answer("python", `    ways = [1] + [0] * amount
    for coin in coins:
        for total in range(coin, amount + 1):
            ways[total] += ways[total - coin]
    return ways[amount] % 10**9 or -1`) },
  ],
  slow: [
    answer("python", `    if amount == 0:
        return 0
    rests = [count_coins(coins, amount - coin) for coin in coins if coin <= amount]
    return min((rest + 1 for rest in rests if rest >= 0), default=-1)`),
    answer("javascript", everyWay("coins.length", "countCoins", "coins").replaceAll("int ", "let ").replace("== 0", "=== 0")),
    answer("java", everyWay("coins.length", "countCoins", "coins")),
    answer("c", everyWay("n", "count_coins", "n, coins")),
    answer("cpp", everyWay("(int)coins.size()", "countCoins", "coins")),
  ],
};
