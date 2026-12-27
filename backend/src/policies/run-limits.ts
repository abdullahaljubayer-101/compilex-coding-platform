import { maxOutputKb, timeLimitSeconds, type Language } from "@compilex/shared";
import type { Program, RunLimits } from "../ports/code-runner.ts";

const shared = {
  totalCpuMs: 15_000,
  outputBytes: maxOutputKb * 1024,
  fileMb: 10,
  processes: 64,
  compileCpuMs: 10_000,
  compileMemoryMb: 512,
};

/** 256 MB for the program, and more where the language itself needs a lot. */
const memoryMb: Record<Language | "sql", number> = { javascript: 320, python: 256, java: 384, c: 256, cpp: 256, sql: 256 };

export function limitsFor(program: Program): RunLimits {
  const language = program.kind === "program" ? program.language : program.kind === "sql" ? "sql" : "javascript";
  return { ...shared, cpuMs: timeLimitSeconds[language] * 1_000, memoryMb: memoryMb[language] };
}

/**
 * What a new machine uses before it can do anything: 3.5 to 3.6 seconds, measured in a real sandbox on 27 December 2026.
 * Vercel counts it for every run, even for an empty program.
 */
export const machineStartCpuMs = 4_000;

/** The most processor time that one job can take, with its machine and what the runner itself needs. */
export const longestJobCpuMs = machineStartCpuMs + shared.compileCpuMs + shared.totalCpuMs + 1_000;

/** A usual run: the start of the machine, the compiler and a few short tests. Small programs need 3.6 seconds in all. */
export const usualJobCpuMs = 5_000;
