import type { Course } from "../course.ts";
import { didItReallyLearn } from "./did-it-really-learn.ts";
import { learningFromExamples } from "./learning-from-examples.ts";
import { learningInSmallSteps } from "./learning-in-small-steps.ts";
import { predictingANumber } from "./predicting-a-number.ts";
import { whenAGoodNumberLies } from "./when-a-good-number-lies.ts";

export const machineLearningBasics: Course = {
  slug: "machine-learning-basics",
  title: "Machine Learning Basics",
  level: "intermediate",
  tags: ["Python", "Data"],
  summary: "Understand how a program can learn from examples, and how to notice when it has learned the wrong thing. In plain Python, without any library.",
  goals: [
    "Explain what training data, a model and its parameters are",
    "Write a program that learns from examples",
    "Test a model honestly with data that it does not know",
    "Ask the right questions when somebody says \"99 percent right\"",
  ],
  lessons: [learningFromExamples, predictingANumber, learningInSmallSteps, didItReallyLearn, whenAGoodNumberLies],
};
