import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
});

export type Environment = z.infer<typeof environmentSchema>;

/** Reads the settings once at the start, so a wrong value stops the app at once and not in the middle of a request. */
export function readEnvironment(variables: NodeJS.ProcessEnv): Environment {
  const result = environmentSchema.safeParse(variables);
  if (result.success) return result.data;

  // Names only. A value could be a secret.
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
  throw new Error(`These environment variables are missing or wrong: ${names.join(", ")}`);
}
