import type { Course } from "../course.ts";
import { dictionaries } from "./dictionaries.ts";
import { functions } from "./functions.ts";
import { listsAndLoops } from "./lists-and-loops.ts";
import { makingDecisions } from "./making-decisions.ts";
import { valuesAndVariables } from "./values-and-variables.ts";

export const introductionToPython: Course = {
  slug: "introduction-to-python",
  title: "Introduction to Python",
  level: "beginner",
  tags: ["Python", "Basics"],
  summary: "Your first steps in programming, from printing a line to a small program that counts words. You need to know nothing before.",
  goals: [
    "Read and write small Python programs",
    "Let a program decide and repeat things",
    "Split your code into functions",
    "Keep data in lists and dictionaries",
  ],
  lessons: [valuesAndVariables, makingDecisions, listsAndLoops, functions, dictionaries],
};
