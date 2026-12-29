import type { Course } from "../course.ts";
import { describingObjects } from "./describing-objects.ts";
import { generics } from "./generics.ts";
import { typesForValues } from "./types-for-values.ts";
import { typingFunctions } from "./typing-functions.ts";
import { unionsAndNarrowing } from "./unions-and-narrowing.ts";

export const typescriptFundamentals: Course = {
  slug: "typescript-fundamentals",
  title: "TypeScript Fundamentals",
  level: "intermediate",
  tags: ["TypeScript", "JavaScript"],
  summary: "Let the compiler find your mistakes before anybody else does. For people who know a little JavaScript.",
  goals: [
    "Read and write types for values, objects and functions",
    "Handle values that can be one thing or another",
    "Understand what the compiler tells you",
    "Write code once and use it safely with many types",
  ],
  lessons: [typesForValues, describingObjects, unionsAndNarrowing, typingFunctions, generics],
};
