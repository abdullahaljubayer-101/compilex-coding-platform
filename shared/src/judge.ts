import { z } from "zod";

/** The languages of the compiler page. A problem says itself which of them it offers. */
export const languages = ["javascript", "python", "java", "c", "cpp"] as const;
export const languageSchema = z.enum(languages, "Choose one of the languages");
export type Language = z.infer<typeof languageSchema>;

export const languageNames: Record<Language | "sql", string> = {
  javascript: "JavaScript",
  python: "Python",
  java: "Java",
  c: "C",
  cpp: "C++",
  sql: "SQL",
};
