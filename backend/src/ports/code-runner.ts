import type { Language } from "@compilex/shared";

/**
 * Runs code of a visitor in a machine of its own: no network, no secrets, few rights, and gone afterwards.
 * It never runs anything inside the process of the API, and it never sees the expected answers.
 */
export interface CodeRunner {
  /**
   * Compiles the code once and runs it for each input, until one run does not end well. One job uses one machine.
   * Throws `RunnerUnavailable` when no result can be given. It never makes one up.
   */
  run(job: RunJob): Promise<RunReport>;
}

export interface RunJob {
  program: Program;
  /** What each run reads. They reach the machine only after the code was compiled. */
  inputs: string[];
  limits: RunLimits;
}

export type Program =
  /** A whole program that reads its input and prints an answer. */
  | { kind: "program"; language: Language; code: string }
  /** Only a function in JavaScript. An input is a JSON list with its arguments, and the output is its result as JSON. */
  | { kind: "function"; name: string; code: string }
  /** One query for SQLite. An input creates the tables, and the output is one JSON list for the names and each row. */
  | { kind: "sql"; code: string };

export interface RunLimits {
  /** Processor time of one run. The time on the clock may be about twice as long. */
  cpuMs: number;
  /** Processor time of all runs together. */
  totalCpuMs: number;
  memoryMb: number;
  outputBytes: number;
  fileMb: number;
  processes: number;
  compileCpuMs: number;
  compileMemoryMb: number;
}

export interface RunReport {
  /** What the compiler says when the code cannot run. Then there are no results. */
  compileError: string | null;
  /** One for each input, or fewer when a run did not end well. */
  results: ProgramResult[];
  /** Everything that the job used, with the compiler. */
  cpuMs: number;
}

export interface ProgramResult {
  outcome: "finished" | "crashed" | "time_limit" | "memory_limit" | "output_limit";
  output: string;
  /** What the program wrote to its error stream, at most 8,000 characters. */
  errors: string;
  exitCode: number | null;
  /** For example "SIGSEGV", when the system stopped the program. */
  signal: string | null;
  cpuMs: number;
  /** Null when the program ended too quickly to measure it. */
  memoryMb: number | null;
}

export class RunnerUnavailable extends Error {
  override readonly name = "RunnerUnavailable";
  /**
   * `busy`: try again soon. `used_up`: the free time of this month is gone. `no_start`: the machine was not ready in
   * time and is stopped, nothing of the visitor has run, and another machine may work. `broken`: anything else.
   */
  readonly reason: "busy" | "used_up" | "no_start" | "broken";
  /** False when there was no machine at all, so nothing was used up. */
  readonly hadMachine: boolean;
  /** The processor time that the machine used, when somebody measured it. */
  readonly cpuMs: number | undefined;

  constructor(reason: RunnerUnavailable["reason"], message: string, options: RunnerErrorOptions = {}) {
    super(message, options);
    this.reason = reason;
    this.hadMachine = options.hadMachine ?? true;
    this.cpuMs = options.cpuMs;
  }
}

interface RunnerErrorOptions extends ErrorOptions {
  hadMachine?: boolean;
  cpuMs?: number | undefined;
}
