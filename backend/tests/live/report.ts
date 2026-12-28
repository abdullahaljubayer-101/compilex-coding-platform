import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

/** Git ignores it. It stays until the next run, so nothing is lost when the terminal is closed. */
const file = join(import.meta.dirname, "../../sandbox-report.txt");

/**
 * Keeps what a test file has measured. `console.log` is not enough for that, because Vitest hides what passed tests
 * print when it uses its short output.
 */
export function report(title: string, lines: string[]): void {
  appendFileSync(file, `\n${title}\n${lines.map((line) => `  ${line}\n`).join("")}`);
}

/** Vitest calls these two in its own process, once before all test files and once after them. */
export function setup(): void {
  writeFileSync(file, `Tests in the real sandbox, ${new Date().toISOString()}\n`);
}

export function teardown(): void {
  process.stdout.write(`\n${readFileSync(file, "utf8")}\nThe same lines are in ${relative(join(import.meta.dirname, "../../.."), file)}.\n`);
}
