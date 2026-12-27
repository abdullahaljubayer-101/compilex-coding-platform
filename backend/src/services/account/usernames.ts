import { randomInt } from "node:crypto";

/** A first username from the name, like "nadia-khan-4821". The person can change it later. */
export function suggestUsername(displayName: string): string {
  const words = displayName
    .normalize("NFKD")
    .toLowerCase()
    .replaceAll(/\p{M}/gu, "")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .slice(0, 20)
    .replaceAll(/^-+|-+$/g, "");
  return `${words || "coder"}-${randomInt(1000, 10_000)}`;
}
