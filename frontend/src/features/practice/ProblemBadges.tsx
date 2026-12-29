import { difficultyNames, type Difficulty, type ProblemState } from "@compilex/shared";
import { CircleCheck, CircleDashed } from "lucide-react";
import { cn } from "@/lib/utils";

const colors: Record<Difficulty, string> = {
  easy: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  medium: "border-amber-400/40 bg-amber-400/10 text-amber-200",
  hard: "border-compilex-red-light/50 bg-compilex-red/15 text-[#ff9aab]",
};

export const DifficultyBadge = ({ difficulty }: { difficulty: Difficulty }) => (
  <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", colors[difficulty])}>
    {difficultyNames[difficulty]}
  </span>
);

/** Nothing for a problem that is still new. */
export function StateMark({ state }: { state: ProblemState }) {
  if (state === null) return null;
  const [Icon, text, color] =
    state === "solved" ? [CircleCheck, "Solved", "text-emerald-400"] : [CircleDashed, "Started", "text-amber-300"];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap", color)}>
      <Icon className="size-4" aria-hidden /> {text}
    </span>
  );
}
