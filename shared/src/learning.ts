import { z } from "zod";

/** From easy to hard. */
export const courseLevels = ["beginner", "intermediate", "advanced"] as const;
export const courseLevelSchema = z.enum(courseLevels);
export type CourseLevel = z.infer<typeof courseLevelSchema>;

export const courseLevelNames: Record<CourseLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const exampleLanguages = ["python", "typescript"] as const;
export const exampleLanguageSchema = z.enum(exampleLanguages);
export type ExampleLanguage = z.infer<typeof exampleLanguageSchema>;

/** Points for a quiz that is passed for the first time. */
export const lessonQuizXp = 10;
