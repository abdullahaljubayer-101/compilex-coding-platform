import { meetingRooms } from "../../../content/problems/meeting-rooms.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const start: Partial<Record<Answer["language"], string>> = {
  javascript: `  for (const [start, minutes] of meetings) {
    // Write your answer here
  }
  return [0, 0];`,
  python: `    for start, minutes in meetings:
        pass  # Write your answer here
    return 0, 0`,
  java: "    // Write your answer here\n    return new int[] {0, 0};",
  c: "  // Write your answer here\n  *rooms = 0;\n  *first = 0;",
  cpp: "  // Write your answer here\n  return {0, 0};",
};
const answer = (language: Answer["language"], body: string, ...more: [string, string][]) =>
  complete(meetingRooms, language, [start[language]!, body], ...more);

const python = `    starts = sorted(start for start, _ in meetings)
    ends = sorted(start + minutes for start, minutes in meetings)
    best = first = ended = 0
    for count, start in enumerate(starts, 1):
        while ends[ended] <= start:
            ended += 1
        if count - ended > best:
            best, first = count - ended, start
    return best, first`;

export const meetingRoomsAnswers: Answers = {
  right: [
    answer("javascript", `  const changes = new Array(100_000).fill(0);
  for (const [start, minutes] of meetings) {
    changes[start]++;
    changes[start + minutes]--;
  }
  let best = 0, first = 0, running = 0;
  changes.forEach((change, minute) => {
    running += change;
    if (running > best) {
      best = running;
      first = minute;
    }
  });
  return [best, first];`),
    answer("javascript", `  const starts = meetings.map(([start]) => start).sort((a, b) => a - b);
  const ends = meetings.map(([start, minutes]) => start + minutes).sort((a, b) => a - b);
  let best = 0, first = 0, ended = 0;
  starts.forEach((start, index) => {
    while (ends[ended] <= start) ended++;
    if (index + 1 - ended > best) {
      best = index + 1 - ended;
      first = start;
    }
  });
  return [best, first];`),
    answer("python", python),
    answer("java", `    Integer[] order = new Integer[starts.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, Comparator.comparingInt(i -> starts[i]));
    PriorityQueue<Integer> ends = new PriorityQueue<>();
    int best = 0, first = 0;
    for (int i : order) {
      while (!ends.isEmpty() && ends.peek() <= starts[i]) ends.poll();
      ends.add(starts[i] + minutes[i]);
      if (ends.size() > best) {
        best = ends.size();
        first = starts[i];
      }
    }
    return new int[] {best, first};`),
    answer("c", `  static int changes[100000];
  for (int i = 0; i < n; i++) {
    changes[starts[i]]++;
    changes[starts[i] + minutes[i]]--;
  }
  int running = 0;
  *rooms = 0;
  for (int minute = 0; minute < 100000; minute++) {
    running += changes[minute];
    if (running > *rooms) {
      *rooms = running;
      *first = minute;
    }
  }`),
    answer("cpp", `  vector<pair<int, int>> changes;
  for (auto [start, minutes] : meetings) {
    changes.push_back({start, 1});
    changes.push_back({start + minutes, -1});
  }
  sort(changes.begin(), changes.end());
  int running = 0, best = 0, first = 0;
  for (auto [minute, change] : changes) {
    running += change;
    if (running > best) {
      best = running;
      first = minute;
    }
  }
  return {best, first};`),
  ],
  wrong: [
    { mistake: "lets nobody start in the minute in which a meeting ends", ...answer("python", python.replace("ends[ended] <= start", "ends[ended] < start")) },
    { mistake: "gives the last full minute and not the first", ...answer("python", python.replace("> best:", ">= best:")) },
    { mistake: "forgets to sort", ...answer("python", python.replaceAll("sorted(", "list(").replace("while ends[ended]", "while ended < count - 1 and ends[ended]")) },
    {
      mistake: "counts the meetings that touch each other in a row",
      ...answer("javascript", `  meetings.sort((a, b) => a[0] - b[0]);
  let best = 0, first = 0, running = 0, end = 0;
  for (const [start, minutes] of meetings) {
    running = start < end ? running + 1 : 1;
    end = Math.max(end, start + minutes);
    if (running > best) {
      best = running;
      first = start;
    }
  }
  return [best, first];`),
    },
  ],
  slow: [
    answer("python", `    best = first = 0
    for start, _ in meetings:
        count = sum(1 for other, minutes in meetings if other <= start < other + minutes)
        if count > best or (count == best and start < first):
            best, first = count, start
    return best, first`),
    answer("javascript", `  let best = 0, first = 0;
  for (const [start] of meetings) {
    let count = 0;
    for (const [other, minutes] of meetings) if (other <= start && start < other + minutes) count++;
    if (count > best || (count === best && start < first)) {
      best = count;
      first = start;
    }
  }
  return [best, first];`),
    answer("java", `    int best = 0, first = 0;
    for (int start : starts) {
      int count = 0;
      for (int j = 0; j < starts.length; j++) if (starts[j] <= start && start < starts[j] + minutes[j]) count++;
      if (count > best || (count == best && start < first)) {
        best = count;
        first = start;
      }
    }
    return new int[] {best, first};`),
    answer("c", `  *rooms = 0;
  *first = 0;
  for (int i = 0; i < n; i++) {
    int count = 0;
    for (int j = 0; j < n; j++) if (starts[j] <= starts[i] && starts[i] < starts[j] + minutes[j]) count++;
    if (count > *rooms || (count == *rooms && starts[i] < *first)) {
      *rooms = count;
      *first = starts[i];
    }
  }`),
    answer("cpp", `  int best = 0, first = 0;
  for (const Meeting& meeting : meetings) {
    int count = 0;
    for (const Meeting& other : meetings) if (other.start <= meeting.start && meeting.start < other.start + other.minutes) count++;
    if (count > best || (count == best && meeting.start < first)) {
      best = count;
      first = meeting.start;
    }
  }
  return {best, first};`),
  ],
};
