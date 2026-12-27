import type { Task } from "./task.ts";

export const sum: Task = {
  slug: "sum-of-a-list",
  title: "Sum of a list",
  statement: [
    "The first line holds a number n. The second line holds n whole numbers with spaces between them.",
    "Print their sum. There can be up to 1,000 numbers between -1,000,000 and 1,000,000, and n can be 0.",
  ],
  kind: { type: "program", languages: ["javascript", "python", "java", "c", "cpp"] },
  checker: "text",
  starters: {
    javascript: `const lines = require("fs").readFileSync(0, "utf8").split("\\n");
const numbers = (lines[1] ?? "").split(" ").filter(Boolean).map(Number);

function sum(numbers) {
  // Write your answer here
  return 0;
}

console.log(sum(numbers));
`,
    python: `def sum_of(numbers):
    # Write your answer here
    return 0


count = int(input())
numbers = list(map(int, input().split())) if count > 0 else []
print(sum_of(numbers))
`,
    java: `import java.util.*;

class Main {
  static long sum(int[] numbers) {
    // Write your answer here
    return 0;
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    int[] numbers = new int[in.nextInt()];
    for (int i = 0; i < numbers.length; i++) numbers[i] = in.nextInt();
    System.out.println(sum(numbers));
  }
}
`,
    c: `#include <stdio.h>

long sum(int count, const int numbers[]) {
  // Write your answer here
  return 0;
}

int main(void) {
  int count, numbers[1000];
  scanf("%d", &count);
  for (int i = 0; i < count; i++) scanf("%d", &numbers[i]);
  printf("%ld\\n", sum(count, numbers));
}
`,
    cpp: `#include <iostream>
#include <vector>
using namespace std;

long long sum(const vector<int>& numbers) {
  // Write your answer here
  return 0;
}

int main() {
  int count;
  cin >> count;
  vector<int> numbers(count);
  for (int& number : numbers) cin >> number;
  cout << sum(numbers) << endl;
}
`,
  },
  examples: ["3\n1 2 3\n", "4\n10 -4 0 5\n", "1\n7\n"],
  hidden: (random) => {
    const list = (count: number, most: number) =>
      `${count}\n${Array.from({ length: count }, () => random.between(-most, most)).join(" ")}\n`;
    return [
      "0\n\n",
      `1\n${random.between(-1_000_000, -1)}\n`,
      `2\n1000000 ${random.between(900_000, 1_000_000)}\n`,
      list(random.between(5, 20), 100),
      list(random.between(50, 100), 10_000),
      `1000\n${Array<number>(999).fill(1_000_000).join(" ")} ${random.between(1, 1_000_000)}\n`,
      `1000\n${Array<number>(999).fill(-1_000_000).join(" ")} ${random.between(-1_000_000, 0)}\n`,
      list(1_000, 1_000_000),
    ];
  },
  answer(input) {
    const [, numbers = ""] = input.split("\n");
    return `${numbers.split(" ").reduce((total, number) => total + Number(number), 0)}\n`;
  },
};
