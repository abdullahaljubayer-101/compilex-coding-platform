import { twoSum } from "../../../content/problems/two-sum.ts";
import { complete, type Answers } from "./answers.ts";

const raw = String.raw;
const start = {
  javascript: "  // Write your answer here\n  return [0, 0];",
  python: "    # Write your answer here\n    return 0, 0",
  java: "    // Write your answer here\n    return new int[] {0, 0};",
  c: "  // Write your answer here\n  *first = 0;\n  *second = 0;",
  cpp: "  // Write your answer here\n  return {0, 0};",
};
const answer = (language: keyof typeof start, body: string, ...more: [string, string][]) =>
  complete(twoSum, language, [start[language], body], ...more);

const everyPairInPython = `    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            if prices[i] + prices[j] == target:
                return i + 1, j + 1`;

export const twoSumAnswers: Answers = {
  right: [
    answer("javascript", `  const seen = new Map();
  for (let i = 0; i < prices.length; i++) {
    const other = seen.get(target - prices[i]);
    if (other) return [other, i + 1];
    seen.set(prices[i], i + 1);
  }`),
    answer("python", `    seen = {}
    for position, price in enumerate(prices, 1):
        if target - price in seen:
            return seen[target - price], position
        seen[price] = position`),
    answer("java", `    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < prices.length; i++) {
      Integer other = seen.get(target - prices[i]);
      if (other != null) return new int[] {other, i + 1};
      seen.put(prices[i], i + 1);
    }
    return null;`),
    answer(
      "c",
      `  Item *items = malloc(n * sizeof(Item));
  for (int i = 0; i < n; i++) items[i] = (Item){prices[i], i + 1};
  qsort(items, n, sizeof(Item), by_price);
  int left = 0, right = n - 1;
  while (items[left].price + items[right].price != target) {
    if (items[left].price + items[right].price < target) left++;
    else right--;
  }
  int a = items[left].position, b = items[right].position;
  *first = a < b ? a : b;
  *second = a < b ? b : a;`,
      ["// Put the two", raw`typedef struct { int price, position; } Item;

int by_price(const void *a, const void *b) {
  return ((const Item *)a)->price - ((const Item *)b)->price;
}

// Put the two`],
    ),
    answer("cpp", `  unordered_map<int, int> seen;
  for (int i = 0; i < (int)prices.size(); i++) {
    auto other = seen.find(target - prices[i]);
    if (other != seen.end()) return {other->second, i + 1};
    seen[prices[i]] = i + 1;
  }
  return {0, 0};`),
  ],
  wrong: [
    { mistake: "counts the positions from 0", ...answer("python", everyPairInPython.replace("return i + 1, j + 1", "return i, j")) },
    {
      mistake: "buys the same item twice",
      ...answer("javascript", `  for (let i = 0; i < prices.length; i++) {
    const j = prices.indexOf(target - prices[i]);
    if (j >= 0) return [Math.min(i, j) + 1, Math.max(i, j) + 1];
  }`),
    },
    {
      mistake: "finds only the first of two equal prices",
      ...answer("java", `    List<Integer> all = new ArrayList<>();
    for (int price : prices) all.add(price);
    for (int i = 0; i < prices.length; i++) {
      int j = all.indexOf(target - prices[i]);
      if (j > i) return new int[] {i + 1, j + 1};
    }
    return new int[] {0, 0};`),
    },
    {
      mistake: "prints the bigger position first",
      ...answer("python", everyPairInPython.replace("return i + 1, j + 1", "return j + 1, i + 1")),
    },
  ],
  slow: [
    answer("python", everyPairInPython),
    answer("javascript", `  for (let i = 0; i < prices.length; i++)
    for (let j = i + 1; j < prices.length; j++) if (prices[i] + prices[j] === target) return [i + 1, j + 1];`),
    answer("java", `    for (int i = 0; i < prices.length; i++)
      for (int j = i + 1; j < prices.length; j++) if (prices[i] + prices[j] == target) return new int[] {i + 1, j + 1};
    return null;`),
    answer("c", `  for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++) if (prices[i] + prices[j] == target) { *first = i + 1; *second = j + 1; return; }`),
    answer("cpp", `  for (int i = 0; i < (int)prices.size(); i++)
    for (int j = i + 1; j < (int)prices.size(); j++) if (prices[i] + prices[j] == target) return {i + 1, j + 1};
  return {0, 0};`),
  ],
};
