import { z } from "zod";
import { RunnerUnavailable, type RunJob, type RunLimits, type RunReport } from "../../ports/code-runner.ts";

/** Where the runner script of `backend/judge` waits for a job. It is the same script on a computer and live. */
export interface Machine {
  write: (text: string) => Promise<void>;
  /** What the script prints, in pieces of any size. */
  output: AsyncIterable<string>;
}

/** Raise it together with `VERSION` in the script, so an old image or snapshot is noticed. */
export const runnerVersion = 1;

const readySchema = z.object({ event: z.literal("ready"), version: z.literal(runnerVersion) });
const compiledSchema = z.object({ event: z.literal("compiled"), message: z.string().nullable(), cpuMs: z.number() });
const doneSchema = z.object({
  event: z.literal("done"),
  results: z.array(
    z.object({
      outcome: z.enum(["finished", "crashed", "time_limit", "memory_limit", "output_limit"]),
      output: z.string(),
      errors: z.string(),
      exitCode: z.number().nullable(),
      signal: z.string().nullable(),
      cpuMs: z.number(),
      memoryMb: z.number().nullable(),
    }),
  ),
  cpuMs: z.number(),
});

/**
 * Hands a job to the script and reads its report. The inputs leave this process only after the code was compiled.
 * `onReady` is called when the machine has started and the script is waiting for the job.
 */
export async function talk(
  { write, output }: Machine,
  { program, inputs, limits }: RunJob,
  onReady: () => void = () => undefined,
): Promise<RunReport> {
  const lines = readLines(output);
  const next = async <T>(schema: z.ZodType<T>): Promise<T> => {
    const { value, done } = await lines.next();
    if (done) throw new RunnerUnavailable("broken", "The runner stopped before it had finished");
    const message = schema.safeParse(parseJson(value));
    if (!message.success) throw new RunnerUnavailable("broken", "The runner sent something unexpected");
    return message.data;
  };

  await next(readySchema);
  onReady();
  await write(line({ ...program, limits: inPythonNames(limits) }));
  const compiled = await next(compiledSchema);
  if (compiled.message !== null) return { compileError: compiled.message, results: [], cpuMs: compiled.cpuMs };

  await write(line({ inputs }));
  const { results, cpuMs } = await next(doneSchema);
  if (results.length === 0 || results.length > inputs.length) {
    throw new RunnerUnavailable("broken", "The runner sent a wrong number of results");
  }
  return { compileError: null, results, cpuMs };
}

const line = (message: object) => `${JSON.stringify(message)}\n`;

const inPythonNames = (limits: RunLimits) => ({
  cpu_ms: limits.cpuMs,
  total_cpu_ms: limits.totalCpuMs,
  memory_mb: limits.memoryMb,
  output_bytes: limits.outputBytes,
  file_mb: limits.fileMb,
  processes: limits.processes,
  compile_cpu_ms: limits.compileCpuMs,
  compile_memory_mb: limits.compileMemoryMb,
});

async function* readLines(pieces: AsyncIterable<string>): AsyncGenerator<string, undefined> {
  let rest = "";
  for await (const piece of pieces) {
    const lines = (rest + piece).split("\n");
    rest = lines.pop() ?? "";
    yield* lines;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
