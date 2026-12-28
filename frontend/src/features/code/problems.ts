import { inSeconds, maxOutputKb, memoryLimitMb, timeLimitSeconds } from "@compilex/shared";
import { CircleX, Clock, MemoryStick, ScrollText } from "lucide-react";
import type { CodeLanguage } from "./CodeEditor";

/** Problems of a program, the same on every page. */
export const problems = {
  compile_error: { Icon: CircleX, tone: "bad", title: "Compile error" },
  runtime_error: { Icon: CircleX, tone: "bad", title: "The program crashed" },
  time_limit: { Icon: Clock, tone: "warning", title: "Time limit reached" },
  memory_limit: { Icon: MemoryStick, tone: "warning", title: "Memory limit reached" },
  output_limit: { Icon: ScrollText, tone: "warning", title: "Too much output" },
} as const;

export function explainLimit(limit: "time_limit" | "memory_limit" | "output_limit", language: CodeLanguage): string {
  switch (limit) {
    case "time_limit":
      return `It may use ${inSeconds(timeLimitSeconds[language])} of computing time and was stopped. Look for a loop that never ends.`;
    case "memory_limit":
      return `It may use ${memoryLimitMb} MB of memory and was stopped. Look for a list that never stops growing.`;
    case "output_limit":
      return `It may print ${maxOutputKb} KB and was stopped. Look for a loop that prints too often.`;
  }
}
