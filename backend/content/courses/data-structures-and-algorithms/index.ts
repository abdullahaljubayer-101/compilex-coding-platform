import type { Course } from "../course.ts";
import { countingSteps } from "./counting-steps.ts";
import { findingThingsFast } from "./finding-things-fast.ts";
import { recursion } from "./recursion.ts";
import { sortingAndBinarySearch } from "./sorting-and-binary-search.ts";
import { stacksQueuesAndGraphs } from "./stacks-queues-and-graphs.ts";

export const dataStructuresAndAlgorithms: Course = {
  slug: "data-structures-and-algorithms",
  title: "Data Structures & Algorithms",
  level: "advanced",
  tags: ["Algorithms", "Python"],
  summary: "Choose the right way to keep your data, and see why one program is ready at once while another one never ends. The examples are in Python.",
  goals: [
    "Say how a program behaves when the data grows",
    "Choose between a list, a dictionary, a heap and a queue",
    "Search in sorted data and in a map of points",
    "Solve big questions with the answers to smaller ones",
  ],
  lessons: [countingSteps, findingThingsFast, sortingAndBinarySearch, stacksQueuesAndGraphs, recursion],
};
