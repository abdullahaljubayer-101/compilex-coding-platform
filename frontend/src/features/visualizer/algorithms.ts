import type { AlgorithmId } from "@compilex/shared";

/** What the page says about each algorithm. */
export const algorithms = [
  {
    id: "bubble-sort",
    label: "Bubble sort",
    kind: "sort",
    about: "It compares neighbors and lets them change places. After each round, the biggest number that is left has moved to its place, like a bubble that goes up.",
    speed: "Easy to understand, but slow. Twice as many numbers need about four times as many steps.",
  },
  {
    id: "merge-sort",
    label: "Merge sort",
    kind: "sort",
    about: "It cuts the numbers into halves until every part has only one number. Then it puts the parts together again, and always takes the smaller first number.",
    speed: "Fast, also for a very long list. It needs a second place in memory to put the parts together.",
  },
  {
    id: "quick-sort",
    label: "Quick sort",
    kind: "sort",
    about: "It chooses one number, the pivot, and puts all smaller numbers on its left. Then it does the same with both sides.",
    speed: "Mostly very fast. With a bad pivot, like the biggest number each time, it gets as slow as bubble sort.",
  },
  {
    id: "binary-search",
    label: "Binary search",
    kind: "search",
    about: "It looks at the number in the middle. If that one is too small or too big, half of the list is out at once. The list has to be in order for this.",
    speed: "Very fast. A list with a million numbers needs only about 20 looks.",
  },
  {
    id: "breadth-first",
    label: "Breadth first (BFS)",
    kind: "graph",
    about: "It visits all neighbors of the first point, then their neighbors, and so on. A queue remembers who is next. So it reaches every point on a shortest way.",
    speed: "Good for the shortest way in a map where every connection is equally long. It looks at each connection at most twice.",
  },
  {
    id: "depth-first",
    label: "Depth first (DFS)",
    kind: "graph",
    about: "It follows one way as far as it goes. When there is nothing new, it goes back to the last point that has another way.",
    speed: "Good for finding any way out, like in a maze. It looks at each connection at most twice.",
  },
] as const satisfies { id: AlgorithmId; [text: string]: string }[];

export type Algorithm = (typeof algorithms)[number];
