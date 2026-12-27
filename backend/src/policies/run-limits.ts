import type { Language } from "@compilex/shared";
import type { Program, RunLimits } from "../ports/code-runner.ts";

const shared = {
  totalCpuMs: 15_000,
  outputBytes: 64 * 1024,
  fileMb: 10,
  processes: 64,
  compileCpuMs: 10_000,
  compileMemoryMb: 512,
};

/** 256 MB for the program, and more where the language itself needs a lot. */
const each: Record<Language | "sql", { cpuMs: number; memoryMb: number }> = {
  javascript: { cpuMs: 2_000, memoryMb: 320 },
  python: { cpuMs: 4_000, memoryMb: 256 },
  java: { cpuMs: 4_000, memoryMb: 384 },
  c: { cpuMs: 2_000, memoryMb: 256 },
  cpp: { cpuMs: 2_000, memoryMb: 256 },
  sql: { cpuMs: 2_000, memoryMb: 256 },
};

export function limitsFor(program: Program): RunLimits {
  const language = program.kind === "program" ? program.language : program.kind === "sql" ? "sql" : "javascript";
  return { ...shared, ...each[language] };
}

/** The most processor time that one job can take, with what the runner itself needs. */
export const longestJobCpuMs = shared.compileCpuMs + shared.totalCpuMs + 1_000;
