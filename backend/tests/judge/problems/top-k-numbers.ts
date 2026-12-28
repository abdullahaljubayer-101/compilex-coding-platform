import { topKNumbers } from "../../../content/problems/top-k-numbers.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

/** `extra` is what comes before the two methods. */
function answer(language: Answer["language"], add: string, show: string, extra = "") {
  switch (language) {
    case "python":
      return complete(topKNumbers, language, ["pass  # Write your answer here", add], ["pass  # Write your answer here", show]);
    case "javascript":
      return complete(topKNumbers, language, ["// Write your answer here", add], ["// Write your answer here\n    return null;", show]);
    case "java":
      return complete(topKNumbers, language, ["  final int k;", `  final int k;\n${extra}`], ["// Write your answer here", add], ["// Write your answer here\n    return null;", show]);
    case "c":
      return complete(topKNumbers, language, ["int k;", `int k;\n${extra}`], ["// Write your answer here", add], ["// Write your answer here\n  return -1;", show]);
    default:
      return complete(topKNumbers, language, ["  size_t k;", `  size_t k;\n${extra}`], ["// Write your answer here", add], ["// Write your answer here\n    return -1;", show]);
  }
}

const python = [
  `heapq.heappush(self.scores, score)
        if len(self.scores) > self.k:
            heapq.heappop(self.scores)`,
  "return self.scores[0] if len(self.scores) == self.k else None",
] as const;

const javascript = `const heap = this.scores;
    let place = heap.length;
    heap.push(score);
    while (place > 0) {
      const parent = (place - 1) >> 1;
      if (heap[parent] <= score) break;
      heap[place] = heap[parent];
      place = parent;
    }
    heap[place] = score;
    if (heap.length <= this.k) return;
    const last = heap.pop();
    place = 0;
    for (;;) {
      let child = 2 * place + 1;
      if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
      if (child >= heap.length || heap[child] >= last) break;
      heap[place] = heap[child];
      place = child;
    }
    heap[place] = last;`;

const sortAgain = `static int compare(const void *a, const void *b) {
  return *(const int *)b - *(const int *)a;
}

int scores[100000], sorted[100000], count = 0;`;

export const topKNumbersAnswers: Answers = {
  right: [
    answer("javascript", javascript, "return this.scores.length === this.k ? this.scores[0] : null;"),
    answer("python", ...python),
    answer("java", "scores.add(score);\n    if (scores.size() > k) scores.poll();", "return scores.size() == k ? scores.peek() : null;", "  final PriorityQueue<Integer> scores = new PriorityQueue<>();"),
    answer("c", `int place;
  if (count < k) {
    // Move up from the end
    for (place = count++; place > 0 && heap[(place - 1) / 2] > score; place = (place - 1) / 2) heap[place] = heap[(place - 1) / 2];
  } else {
    if (score <= heap[0]) return;
    // Take the place of the smallest one and move down
    for (place = 0; 2 * place + 1 < count;) {
      int child = 2 * place + 1;
      if (child + 1 < count && heap[child + 1] < heap[child]) child++;
      if (heap[child] >= score) break;
      heap[place] = heap[child];
      place = child;
    }
  }
  heap[place] = score;`, "return count == k ? heap[0] : -1;", "int heap[20000], count = 0;"),
    answer("cpp", "scores.push(score);\n    if (scores.size() > k) scores.pop();", "return scores.size() == k ? scores.top() : -1;", "  priority_queue<int, vector<int>, greater<int>> scores;"),
  ],
  wrong: [
    { mistake: "lets equal scores share a place", ...answer("python", python[0].replace("heapq.heappush", "if score in self.scores:\n            return\n        heapq.heappush"), python[1]) },
    { mistake: "gives the best score", ...answer("python", python[0], "return max(self.scores) if len(self.scores) == self.k else None") },
    { mistake: "shows the smallest score while places are free", ...answer("python", python[0], "return self.scores[0] if self.scores else None") },
    { mistake: "keeps one score too many", ...answer("java", "scores.add(score);\n    if (scores.size() > k + 1) scores.poll();", "return scores.size() >= k ? scores.peek() : null;", "  final PriorityQueue<Integer> scores = new PriorityQueue<>();") },
    { mistake: "sorts numbers like words", ...answer("javascript", "this.scores.push(score);\n    if (this.scores.length <= 2000) this.scores.sort().reverse();", "return this.scores[this.k - 1] ?? null;") },
    { mistake: "keeps the smallest scores", ...answer("cpp", "scores.push(score);\n    if (scores.size() > k) scores.pop();", "return scores.size() == k ? scores.top() : -1;", "  priority_queue<int> scores;") },
  ],
  slow: [
    answer("python", "self.scores.append(score)", "return sorted(self.scores, reverse=True)[self.k - 1] if len(self.scores) >= self.k else None"),
    answer("javascript", "this.scores.push(score);", "return [...this.scores].sort((a, b) => b - a)[this.k - 1] ?? null;"),
    answer("java", "scores.add(score);", `if (scores.size() < k) return null;
    int[] sorted = scores.stream().mapToInt(score -> score).toArray();
    Arrays.sort(sorted);
    return sorted[sorted.length - k];`, "  final List<Integer> scores = new ArrayList<>();"),
    answer("c", "scores[count++] = score;", `if (count < k) return -1;
  memcpy(sorted, scores, count * sizeof(int));
  qsort(sorted, count, sizeof(int), compare);
  return sorted[k - 1];`, sortAgain),
    answer("cpp", "scores.push_back(score);", `if (scores.size() < k) return -1;
    vector<int> sorted = scores;
    sort(sorted.rbegin(), sorted.rend());
    return sorted[k - 1];`, "  vector<int> scores;"),
  ],
};
