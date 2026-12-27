export interface Logger {
  error(message: string, details: Record<string, unknown>): void;
}

/** Writes one line of JSON for each entry, which hosting services can search. */
export const consoleLogger: Logger = {
  error(message, details) {
    console.error(JSON.stringify({ level: "error", message, ...details }));
  },
};

/**
 * Describes an error for the log.
 * Database messages can repeat what a person typed, so only their code and the place in our code are kept.
 */
export function describeError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { name: "NotAnError", type: typeof error };

  const place = error.stack?.split("\n").filter((line) => line.trimStart().startsWith("at ")) ?? [];
  const description: Record<string, unknown> = { name: error.name, stack: place.map((line) => line.trim()) };
  if ("code" in error) description["code"] = error.code;
  if (!isDatabaseError(error)) description["message"] = error.message;
  if (error.cause !== undefined) description["cause"] = describeError(error.cause);
  return description;
}

function isDatabaseError(error: Error): boolean {
  return "severity" in error;
}
