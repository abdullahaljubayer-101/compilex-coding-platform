import type { ProblemDetails } from "@compilex/shared";

/** The input of a function is a list of arguments, so it is shown as the call that the judge makes. */
export function describeInput({ functionName }: Pick<ProblemDetails, "functionName">, input: string): string {
  if (functionName === null) return input;
  const given = JSON.parse(input) as unknown[];
  const short = `${functionName}(${given.map((value) => JSON.stringify(value)).join(", ")})`;
  if (short.length <= 60) return short;
  return `${functionName}(\n${given.map((value) => indent(write(value))).join(",\n")}\n)`;
}

/** The result of a function, or what a program prints. */
export function describeOutput({ functionName }: Pick<ProblemDetails, "functionName">, output: string): string {
  return functionName === null ? output : write(JSON.parse(output));
}

/** Like JSON, but a list of small things keeps each of them on one line. */
function write(value: unknown): string {
  const short = JSON.stringify(value);
  if (short.length <= 60 || typeof value !== "object" || value === null) return short;
  const [open, close, parts] = Array.isArray(value)
    ? ["[", "]", value.map(write)]
    : ["{", "}", Object.entries(value).map(([key, part]) => `${JSON.stringify(key)}: ${write(part)}`)];
  return `${open}\n${parts.map(indent).join(",\n")}\n${close}`;
}

const indent = (text: string) => text.replaceAll(/^/gm, "  ");
