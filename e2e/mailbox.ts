import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "@playwright/test";
import { emailFolder } from "./playwright.config.ts";

interface Email {
  to: string;
  subject: string;
  text: string;
}

/** What arrived at one address, oldest first. */
export function readMailbox(address: string): Email[] {
  if (!existsSync(emailFolder)) return [];
  return readdirSync(emailFolder)
    .filter((file) => file.endsWith(".json"))
    .toSorted()
    .map((file) => JSON.parse(readFileSync(join(emailFolder, file), "utf8")) as Email)
    .filter(({ to }) => to === address);
}

/** Waits for the next email and returns the code in it, like a person who looks into the mailbox. */
export async function waitForCode(address: string, count = 1): Promise<string> {
  await expect.poll(() => readMailbox(address).length).toBeGreaterThanOrEqual(count);
  return /^\d{6}$/m.exec(readMailbox(address)[count - 1]!.text)![0];
}

/** A new made-up address for each test, so tests never meet. */
export const newAddress = (name: string) => `${name}-${crypto.randomUUID().slice(0, 8)}@example.com`;
