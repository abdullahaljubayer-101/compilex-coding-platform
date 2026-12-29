import { threeSum } from "../../../content/problems/three-sum.ts";
import { complete, type Answers } from "./answers.ts";

const start = {
  javascript: "  // Write your answer here\n  return -1;",
  python: "    # Write your answer here\n    return -1",
  java: "    // Write your answer here\n    return -1;",
  c: "  // Write your answer here\n  return -1;",
  cpp: "  // Write your answer here\n  return -1;",
};
const answer = (language: keyof typeof start, body: string, ...more: [string, string][]) =>
  complete(threeSum, language, [start[language], body], ...more);

/** Java, C and C++ write this part in the same way. */
const twoPointers = (n: string) => `  int count = 0;
  for (int first = 0; first < ${n}; first++) {
    if (first > 0 && cards[first] == cards[first - 1]) continue;
    int left = first + 1, right = ${n} - 1;
    while (left < right) {
      int sum = cards[first] + cards[left] + cards[right];
      if (sum == 0) {
        count++;
        while (left < right && cards[left] == cards[left + 1]) left++;
      }
      if (sum <= 0) left++;
      else right--;
    }
  }
  return count;`;

/** Sorted and without repeats, as good as three loops can be. */
const threeLoops = (n: string) => `  int count = 0;
  for (int i = 0; i < ${n}; i++) {
    if (i > 0 && cards[i] == cards[i - 1]) continue;
    for (int j = i + 1; j < ${n}; j++) {
      if (j > i + 1 && cards[j] == cards[j - 1]) continue;
      for (int k = j + 1; k < ${n}; k++) {
        if (cards[i] + cards[j] + cards[k] == 0) { count++; break; }
      }
    }
  }
  return count;`;

const compare: [string, string] = [
  "int count_groups(",
  "int compare(const void *a, const void *b) { return *(const int *)a - *(const int *)b; }\n\nint count_groups(",
];
const sortInC = "  qsort(cards, n, sizeof(int), compare);\n";
const sortInCpp = "  sort(cards.begin(), cards.end());\n";

export const threeSumAnswers: Answers = {
  right: [
    answer("javascript", `  cards.sort((a, b) => a - b);
  let count = 0;
  for (let first = 0; first < cards.length; first++) {
    if (first > 0 && cards[first] === cards[first - 1]) continue;
    let left = first + 1, right = cards.length - 1;
    while (left < right) {
      const sum = cards[first] + cards[left] + cards[right];
      if (sum === 0) {
        count++;
        while (left < right && cards[left] === cards[left + 1]) left++;
      }
      if (sum <= 0) left++;
      else right--;
    }
  }
  return count;`),
    answer("python", `    cards.sort()
    count = 0
    for first in range(len(cards)):
        if first > 0 and cards[first] == cards[first - 1]:
            continue
        left, right = first + 1, len(cards) - 1
        while left < right:
            total = cards[first] + cards[left] + cards[right]
            if total == 0:
                count += 1
                while left < right and cards[left] == cards[left + 1]:
                    left += 1
            if total <= 0:
                left += 1
            else:
                right -= 1
    return count`),
    answer("java", `    Arrays.sort(cards);\n${twoPointers("cards.length")}`),
    answer("c", sortInC + twoPointers("n"), compare),
    answer("cpp", `  int n = cards.size();\n${sortInCpp}${twoPointers("n")}`),
  ],
  wrong: [
    {
      mistake: "counts the same group again when a number is there twice",
      ...answer("python", `    count = 0
    for i in range(min(len(cards), 60)):
        for j in range(i + 1, min(len(cards), 60)):
            count += cards[j + 1 :].count(-cards[i] - cards[j])
    return count`),
    },
    {
      mistake: "uses the same card twice",
      ...answer("javascript", `  const all = new Set(cards), groups = new Set();
  for (const a of all) for (const b of all) if (all.has(-a - b)) groups.add([a, b, -a - b].sort((x, y) => x - y).join());
  return groups.size;`),
    },
    {
      mistake: "forgets that one number can be there three times",
      ...answer("java", `    int[] different = Arrays.stream(cards).distinct().sorted().toArray();
    Set<Integer> all = new HashSet<>();
    for (int card : different) all.add(card);
    int count = 0;
    for (int i = 0; i < different.length; i++)
      for (int j = i + 1; j < different.length; j++) {
        int third = -different[i] - different[j];
        if (third > different[j] && all.contains(third)) count++;
      }
    return count;`),
    },
  ],
  slow: [
    answer("c", sortInC + threeLoops("n"), compare),
    answer("cpp", `  int n = cards.size();\n${sortInCpp}${threeLoops("n")}`),
    answer("java", `    Arrays.sort(cards);\n${threeLoops("cards.length")}`),
    answer("javascript", `  cards.sort((a, b) => a - b);\n${threeLoops("cards.length").replaceAll("int ", "let ")}`),
    answer("python", `    cards.sort()
    groups = set()
    for i in range(len(cards)):
        for j in range(i + 1, len(cards)):
            for k in range(j + 1, len(cards)):
                if cards[i] + cards[j] + cards[k] == 0:
                    groups.add((cards[i], cards[j], cards[k]))
    return len(groups)`),
  ],
};
