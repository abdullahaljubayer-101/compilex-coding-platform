import { z } from "zod";

export const categories = ["algorithms", "data_structures", "frontend", "backend", "database"] as const;
export const categorySchema = z.enum(categories);
export type Category = z.infer<typeof categorySchema>;

export const categoryNames: Record<Category, string> = {
  algorithms: "Algorithms",
  data_structures: "Data Structures",
  frontend: "Frontend",
  backend: "Backend",
  database: "Database",
};

/** From easy to hard. */
export const difficulties = ["easy", "medium", "hard"] as const;
export const difficultySchema = z.enum(difficulties);
export type Difficulty = z.infer<typeof difficultySchema>;

export const difficultyNames: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

/** Points for solving a problem. Each person gets them once for each problem. */
export const xpFor: Record<Difficulty, number> = { easy: 50, medium: 100, hard: 150 };
