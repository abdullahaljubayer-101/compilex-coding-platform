import { languageNames, maxOutputKb, memoryLimitMb, timeLimitSeconds, type Language, type RunResult } from "@compilex/shared";
import { CircleCheck } from "lucide-react";
import { problems } from "@/features/code/problems";
import { Headline, Printed, UsedUp } from "@/features/code/RunBox";

/** How a program on the compiler page ended. */
export function RunReport({ result, language }: { result: RunResult; language: Language }) {
  const { outcome, output, errors, compileMessage, cpuMs, memoryMb } = result;
  return (
    <>
      {outcome === "finished" ? (
        <Headline Icon={CircleCheck} tone="good" title="Finished" />
      ) : (
        <Headline {...problems[outcome]}>{explain(result, language)}</Headline>
      )}
      {outcome === "compile_error" && <Printed title="Message of the compiler" text={compileMessage || "No message"} />}
      {output && <Printed title="Output" text={output} />}
      {errors && <Printed title="Error messages" text={errors} />}
      {outcome === "finished" && !output && !errors && (
        <p className="text-sm text-muted-foreground">Your program printed nothing.</p>
      )}
      {outcome !== "compile_error" && <UsedUp cpuMs={cpuMs} memoryMb={memoryMb} />}
    </>
  );
}

function explain({ outcome, signal, exitCode }: RunResult, language: Language): string {
  switch (outcome) {
    case "compile_error":
      return `${languageNames[language]} could not read the code, so nothing ran.`;
    case "runtime_error":
      return whyCrashed(signal, exitCode);
    case "time_limit":
      return `It may use ${timeLimitSeconds[language]} seconds of computing time and was stopped. Look for a loop that never ends.`;
    case "memory_limit":
      return `It may use ${memoryLimitMb} MB of memory and was stopped. Look for a list that never stops growing.`;
    case "output_limit":
      return `It may print ${maxOutputKb} KB and was stopped. This is the beginning.`;
    default:
      return "";
  }
}

function whyCrashed(signal: string | null, exitCode: number | null): string {
  if (signal === "SIGSEGV") return "It used memory that does not belong to it, for example a place outside of an array.";
  if (signal === "SIGFPE") return "It did an impossible calculation, for example a division by zero.";
  if (signal !== null) return `The system stopped it with the signal ${signal}.`;
  return `It ended with the exit code ${exitCode ?? "unknown"}. 0 would mean that all went well.`;
}
