import { createHmac } from "node:crypto";

/** Makes the same numbers for the same secret and name each time, and numbers that nobody else can guess. */
export interface Random {
  /** A whole number from `min` to `max`, both included. */
  between(min: number, max: number): number;
  pick<T>(choices: readonly T[]): T;
}

export function createRandom(secret: string, name: string): Random {
  let count = 0;
  const next = () => createHmac("sha256", secret).update(`${name}:${count++}`).digest().readUIntBE(0, 6) / 2 ** 48;
  const between = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return { between, pick: (choices) => choices[between(0, choices.length - 1)]! };
}
