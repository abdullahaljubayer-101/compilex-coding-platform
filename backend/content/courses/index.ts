import type { Course, Path } from "./course.ts";
import { advancedReactPatterns } from "./advanced-react-patterns/index.ts";
import { dataStructuresAndAlgorithms } from "./data-structures-and-algorithms/index.ts";
import { introductionToPython } from "./introduction-to-python/index.ts";
import { machineLearningBasics } from "./machine-learning-basics/index.ts";
import { typescriptFundamentals } from "./typescript-fundamentals/index.ts";
import { uiUxDesignPrinciples } from "./ui-ux-design-principles/index.ts";

/** From the easy ones to the hard ones. */
export const courses: Course[] = [
  introductionToPython,
  typescriptFundamentals,
  uiUxDesignPrinciples,
  dataStructuresAndAlgorithms,
  advancedReactPatterns,
  machineLearningBasics,
];

export const paths: Path[] = [
  {
    slug: "front-end-developer",
    title: "Front-End Developer",
    level: "beginner",
    summary: "Build the part of an app that people see and touch.",
    courses: ["typescript-fundamentals", "ui-ux-design-principles", "advanced-react-patterns"],
  },
  {
    slug: "back-end-developer",
    title: "Back-End Developer",
    level: "intermediate",
    summary: "Write the programs behind a page, which keep the data and follow the rules.",
    courses: ["introduction-to-python", "typescript-fundamentals", "data-structures-and-algorithms"],
  },
  {
    slug: "full-stack-developer",
    title: "Full-Stack Developer",
    level: "advanced",
    summary: "Learn both sides and build a whole app from the first click to the database.",
    courses: ["introduction-to-python", "typescript-fundamentals", "data-structures-and-algorithms", "advanced-react-patterns"],
  },
];
