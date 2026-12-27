import { CircleX, Clock, MemoryStick, ScrollText } from "lucide-react";

/** Problems of a program, the same on every page. */
export const problems = {
  compile_error: { Icon: CircleX, tone: "bad", title: "Compile error" },
  runtime_error: { Icon: CircleX, tone: "bad", title: "The program crashed" },
  time_limit: { Icon: Clock, tone: "warning", title: "Time limit reached" },
  memory_limit: { Icon: MemoryStick, tone: "warning", title: "Memory limit reached" },
  output_limit: { Icon: ScrollText, tone: "warning", title: "Too much output" },
} as const;
