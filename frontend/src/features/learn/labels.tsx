import { courseLevelNames, type CourseLevel } from "@compilex/shared";
import { CircleCheck, Hammer } from "lucide-react";
import { SampleBadge } from "@/components/PersonBadges";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

const label = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

export const LevelLabel = ({ level }: { level: CourseLevel }) => (
  <span className={cn(label, "border-compilex-gray-light text-gray-200")}>{courseLevelNames[level]}</span>
);

/** For everything that is planned, but that nobody has written yet. */
export const NotReadyLabel = () => (
  <span className={cn(label, "border-sky-400/40 bg-sky-400/10 text-sky-200")}>
    <Hammer className="size-3.5" aria-hidden /> Not ready yet
  </span>
);

export const Tags = ({ tags }: { tags: string[] }) => (
  <ul aria-label="Topics" className="flex flex-wrap gap-2">
    {tags.map((tag) => (
      <li key={tag} className="rounded bg-compilex-gray-dark px-2 py-0.5 text-xs text-gray-300">
        {tag}
      </li>
    ))}
  </ul>
);

export const PassedMark = ({ passed }: { passed: { on: string; isSample: boolean } }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-emerald-300">
    <CircleCheck className="size-4 shrink-0" aria-hidden />
    <span>
      Passed on <time dateTime={passed.on}>{formatDate(passed.on)}</time>
    </span>
    {passed.isSample && <SampleBadge />}
  </span>
);
