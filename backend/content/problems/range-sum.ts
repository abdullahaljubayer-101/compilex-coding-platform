import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `set ${number} ${number}` | `sum ${number} ${number}`;
interface Road {
  houses: number;
  commands: Command[];
}

const raw = String.raw;

export const rangeSum = defineProblem<Road>({
  slug: "range-sum-with-updates",
  title: "Range Sum with Updates",
  category: "data_structures",
  difficulty: "hard",
  minutes: 60,
  tags: ["trees", "numbers", "speed"],
  summary: "Count parcels along a road while new ones arrive all the time.",
  statement: [
    "Along a very long road stand houses with the numbers 1 to `h`. Each house has a box for parcels, and all boxes are empty at the start. A delivery service wants to plan its vans, so it asks again and again how many parcels wait in one part of the road.",
    "Follow these commands:",
    "- `set 5 20` means that there are now 20 parcels at house 5, whatever was there before.",
    "- `sum 3 8` asks how many parcels wait at the houses 3 to 8 together, with both ends. Nothing is taken away.",
    "The service only needs one number at the end: add up the answers to all `sum` commands.",
  ],
  given: ["The first line holds two whole numbers: `h`, the number of houses, and `n`, the number of commands.", "Each of the next `n` lines holds one command."],
  wanted: ["Print the sum of all answers. It is 0 when there was no `sum` command."],
  limits: [
    "There are 1 to 300,000 houses and 1 to 100,000 commands.",
    "The number of parcels is between 0 and 999. In `sum a b`, `a` is never bigger than `b`.",
    "The result can be too big for an `int`, but it always fits into 64 bits.",
    "Walking from house to house for each `sum` is too slow for the longest roads.",
  ],
  hints: [
    "Adding up all houses makes `sum` slow. Keeping ready sums for all starts of the road makes `sum` fast, but then every `set` has to change most of them. You need something in between.",
    "Keep sums for groups of houses: for each pair of neighbors, for each group of 4, of 8 and so on. One house belongs to only about 18 groups. And you can put together any part of the road from a few groups.",
    "A Fenwick tree does this with a single array. Place `i` holds the sum of the last `i & -i` houses up to `i`. To add something at house `i`, change place `i`, then go on with `i + (i & -i)` until the end of the road.",
    "To get the sum of the houses 1 to `i`, add place `i`, then go on with `i - (i & -i)` until you reach 0. The part from `a` to `b` is the sum up to `b` minus the sum up to `a - 1`.",
    "The tree can only add. So remember how many parcels each house has, and for `set` add the difference between the new and the old number.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class Road {
  constructor(houses) {
    // Write your answer here
  }

  set(house, parcels) {
    // Write your answer here
  }

  sum(from, to) {
    // Write your answer here
    return -1;
  }
}

const [first, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const road = new Road(Number(first.split(" ")[0]));
let total = 0;
for (const line of lines) {
  const [command, a, b] = line.split(" ");
  if (command === "set") road.set(Number(a), Number(b));
  else total += road.sum(Number(a), Number(b));
}
console.log(total);
`,
    python: raw`import sys


class Road:
    def __init__(self, houses):
        pass  # Write your answer here

    def set(self, house, parcels):
        pass  # Write your answer here

    def sum(self, start, end):
        # Write your answer here
        return -1


# Faster than input() when the list is long
first, *lines = sys.stdin.read().splitlines()
road = Road(int(first.split()[0]))
total = 0
for line in lines:
    command, a, b = line.split()
    if command == "set":
        road.set(int(a), int(b))
    else:
        total += road.sum(int(a), int(b))
print(total)
`,
    java: raw`import java.io.*;
import java.util.*;

class Road {
  Road(int houses) {
    // Write your answer here
  }

  void set(int house, int parcels) {
    // Write your answer here
  }

  long sum(int from, int to) {
    // Write your answer here
    return -1;
  }
}

class Main {
  public static void main(String[] args) throws IOException {
    // Faster than a Scanner when the list is long
    BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
    String[] first = in.readLine().split(" ");
    Road road = new Road(Integer.parseInt(first[0]));
    long total = 0;
    for (int left = Integer.parseInt(first[1]); left > 0; left--) {
      String[] parts = in.readLine().split(" ");
      int a = Integer.parseInt(parts[1]), b = Integer.parseInt(parts[2]);
      if (parts[0].equals("set")) road.set(a, b);
      else total += road.sum(a, b);
    }
    System.out.println(total);
  }
}
`,
    c: raw`#include <stdio.h>
#include <string.h>

int houses;

void set(int house, int parcels) {
  // Write your answer here
}

long long sum(int from, int to) {
  // Write your answer here
  return -1;
}

int main(void) {
  int left, a, b;
  char command[4];
  long long total = 0;
  scanf("%d %d", &houses, &left);
  while (left-- > 0) {
    scanf("%3s %d %d", command, &a, &b);
    if (strcmp(command, "set") == 0) set(a, b);
    else total += sum(a, b);
  }
  printf("%lld\n", total);
}
`,
    cpp: raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Road {
  Road(int houses) {
    // Write your answer here
  }

  void set(int house, int parcels) {
    // Write your answer here
  }

  long long sum(int from, int to) {
    // Write your answer here
    return -1;
  }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int houses, left, a, b;
  string command;
  long long total = 0;
  cin >> houses >> left;
  Road road(houses);
  while (left-- > 0) {
    cin >> command >> a >> b;
    if (command == "set") road.set(a, b);
    else total += road.sum(a, b);
  }
  cout << total << endl;
}
`,
  },
  examples: [
    { case: { houses: 8, commands: ["set 5 20", "set 2 3", "sum 1 8", "sum 3 5"] }, explanation: "All houses together have 23 parcels, and the houses 3 to 5 have 20. So the result is 23 + 20 = 43." },
    { case: { houses: 4, commands: ["set 1 7", "sum 1 1", "set 1 2", "sum 1 4"] }, explanation: "The second `set` replaces the 7 parcels by 2. The answers are 7 and 2." },
    { case: { houses: 5, commands: ["sum 2 4", "set 3 10", "sum 4 5", "sum 3 3"] }, explanation: "The answers are 0, 0 and 10. House 3 is only in the last part." },
  ],
  hidden: (random) => [
    { houses: 1, commands: ["set 1 999"] },
    { houses: 1, commands: ["set 1 5", "sum 1 1", "set 1 0", "sum 1 1", "set 1 8", "set 1 9", "sum 1 1"] },
    { houses: 7, commands: ["set 7 100", "set 1 10", "set 4 1", "sum 1 7", "sum 2 6", "sum 7 7", "sum 1 3", "sum 4 7", "set 7 0", "sum 5 7"] },
    road(random, 10, 60),
    road(random, 63, 400),
    road(random, 1_000, 5_000),
    road(random, 199_999, 3_000),
    longRoad(random, 300_000, 100_000),
  ],
  write: ({ houses, commands }) => `${houses} ${commands.length}\n${commands.join("\n")}\n`,
  solve({ houses, commands }) {
    // Groups of 512 houses, which is another way than in the hints.
    const size = 512;
    const parcels = new Int32Array(houses + 1);
    const groups = new Int32Array(Math.ceil((houses + 1) / size));
    let total = 0;
    for (const command of commands) {
      const [kind, a, b] = command.split(" ");
      const [first, second] = [Number(a), Number(b)];
      if (kind === "set") {
        groups[Math.floor(first / size)]! += second - parcels[first]!;
        parcels[first] = second;
        continue;
      }
      for (let house = first; house <= second; ) {
        const isWholeGroup = house % size === 0 && house + size - 1 <= second;
        total += isWholeGroup ? groups[house / size]! : parcels[house]!;
        house += isWholeGroup ? size : 1;
      }
    }
    return `${total}\n`;
  },
});

function road(random: Random, houses: number, count: number): Road {
  const commands = Array.from({ length: count }, (): Command => {
    const house = random.between(1, houses);
    if (random.between(1, 2) === 1) return `set ${house} ${random.between(0, 999)}`;
    const other = random.between(1, houses);
    return `sum ${Math.min(house, other)} ${Math.max(house, other)}`;
  });
  return { houses, commands };
}

/** Every question is about almost the whole road. */
const longRoad = (random: Random, houses: number, count: number): Road => ({
  houses,
  commands: Array.from({ length: count }, (): Command =>
    random.between(1, 5) === 1
      ? `set ${random.between(1, houses)} ${random.between(0, 999)}`
      : `sum ${random.between(1, 9_999)} ${random.between(houses - 9_999, houses)}`,
  ),
});
