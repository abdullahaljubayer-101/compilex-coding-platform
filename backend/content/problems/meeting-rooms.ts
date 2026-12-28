import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Meeting = [start: number, minutes: number];

const raw = String.raw;

export const meetingRooms = defineProblem<Meeting[]>({
  slug: "meeting-rooms",
  title: "Meeting Rooms",
  category: "algorithms",
  difficulty: "medium",
  minutes: 35,
  tags: ["sorting", "intervals"],
  summary: "Find out how many rooms a new office really needs.",
  statement: [
    "A company plans a new office. It knows all meetings, and wants to build as few rooms as possible. Two meetings cannot use the same room at the same time.",
    "Each meeting has a start and a length, both in minutes. The minute 0 is the moment when the office opens for the first time. A meeting that starts at 10 and takes 5 minutes uses its room in the minutes 10, 11, 12, 13 and 14. So another meeting can start in the same room at 15.",
    "Find the smallest number of rooms that is enough. The company also wants to know when it gets that full: find the first minute in which all these rooms are in use.",
  ],
  given: ["The first line holds `n`, the number of meetings.", "Each of the next `n` lines holds two whole numbers: the start and the length of a meeting."],
  wanted: ["Print the number of rooms and the first minute in which all of them are in use, with a space between them."],
  limits: [
    "There are 1 to 120,000 meetings, in no special order.",
    "Each start is between 0 and 99,900, and each length is between 1 and 99.",
    "Comparing every meeting with every other one is too slow for the longest lists.",
  ],
  hints: [
    "Forget the rooms for a moment. The answer is the highest number of meetings that run in the same minute.",
    "This number only changes when a meeting starts or ends. So look at these moments only, in the order of time.",
    "Sort all starts, and sort all ends on their own. Walk through the starts. Before you count a new meeting, take away all meetings whose end is not later than this start.",
    "There is a way without sorting too: keep a list with one place for each minute. Add 1 where a meeting starts and take 1 away where it ends. Then add up from left to right.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const lines = require("fs").readFileSync(0, "utf8").trim().split("\n").slice(1);
const meetings = lines.map((line) => line.split(" ").map(Number));

function countRooms(meetings) {
  for (const [start, minutes] of meetings) {
    // Write your answer here
  }
  return [0, 0];
}

console.log(countRooms(meetings).join(" "));
`,
    python: raw`import sys


def count_rooms(meetings):
    for start, minutes in meetings:
        pass  # Write your answer here
    return 0, 0


# Faster than input() when the list is long
_, *lines = sys.stdin.read().splitlines()
print(*count_rooms([tuple(map(int, line.split())) for line in lines]))
`,
    java: raw`import java.io.*;
import java.util.*;

class Main {
  static int[] countRooms(int[] starts, int[] minutes) {
    // Write your answer here
    return new int[] {0, 0};
  }

  public static void main(String[] args) throws IOException {
    // Faster than a Scanner when the list is long
    StreamTokenizer in = new StreamTokenizer(new BufferedInputStream(System.in));
    in.nextToken();
    int n = (int) in.nval;
    int[] starts = new int[n], minutes = new int[n];
    for (int i = 0; i < n; i++) {
      in.nextToken();
      starts[i] = (int) in.nval;
      in.nextToken();
      minutes[i] = (int) in.nval;
    }
    int[] answer = countRooms(starts, minutes);
    System.out.println(answer[0] + " " + answer[1]);
  }
}
`,
    c: raw`#include <stdio.h>
#include <stdlib.h>

static int starts[120000], minutes[120000];

// Put the number of rooms into *rooms and the first full minute into *first
void count_rooms(int n, const int starts[], const int minutes[], int *rooms, int *first) {
  // Write your answer here
  *rooms = 0;
  *first = 0;
}

int main(void) {
  int n, rooms, first;
  scanf("%d", &n);
  for (int i = 0; i < n; i++) scanf("%d %d", &starts[i], &minutes[i]);
  count_rooms(n, starts, minutes, &rooms, &first);
  printf("%d %d\n", rooms, first);
}
`,
    cpp: raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

struct Meeting {
  int start, minutes;
};

pair<int, int> countRooms(const vector<Meeting>& meetings) {
  // Write your answer here
  return {0, 0};
}

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  cin >> n;
  vector<Meeting> meetings(n);
  for (Meeting& meeting : meetings) cin >> meeting.start >> meeting.minutes;
  auto [rooms, first] = countRooms(meetings);
  cout << rooms << " " << first << endl;
}
`,
  },
  examples: [
    { case: [[10, 30], [35, 10], [20, 5]], explanation: "At minute 20 the first and the third meeting run together, so two rooms are needed. When the second one starts at 35, the third is over already, so there are never three." },
    { case: [[15, 5], [10, 5], [20, 1]], explanation: "Each meeting starts just when the one before is over. One room is enough, and it is in use from minute 10 on." },
    { case: [[7, 60], [7, 20], [30, 5], [7, 40]], explanation: "Three meetings start at minute 7. Later there are again three at the same time, but the first moment counts." },
  ],
  hidden: (random) => [
    [[0, 1]],
    [[99_900, 99], [0, 99]],
    [[50, 10], [60, 10], [59, 1], [69, 5]],
    [[5, 5], [5, 5], [10, 5], [10, 5], [10, 5], [15, 1]],
    [[100, 99], [101, 97], [102, 95], [198, 50], [199, 50]],
    meetings(random, 25, 200),
    meetings(random, 300, 3_000),
    meetings(random, 4_000, 90_000),
    meetings(random, 120_000, 99_900),
  ],
  write: (all) => `${all.length}\n${all.map((meeting) => meeting.join(" ")).join("\n")}\n`,
  solve(all) {
    const changes = new Int32Array(100_100);
    for (const [start, minutes] of all) {
      changes[start]! += 1;
      changes[start + minutes]! -= 1;
    }
    let [running, most, first] = [0, 0, 0];
    for (const [minute, change] of changes.entries()) {
      running += change;
      if (running > most) [most, first] = [running, minute];
    }
    return `${most} ${first}\n`;
  },
});

const meetings = (random: Random, count: number, lastStart: number) =>
  Array.from({ length: count }, (): Meeting => [random.between(0, lastStart), random.between(1, 99)]);
