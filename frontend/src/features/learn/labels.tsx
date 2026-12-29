import { courseLevelNames, type CourseLevel } from "@compilex/shared";
import { CircleCheck } from "lucide-react";
import { SampleBadge } from "@/components/PersonBadges";
import { formatDate } from "@/lib/dates";

export const LevelLabel = ({ level }: { level: CourseLevel }) => (
  <span className="inline-flex rounded-full border border-compilex-gray-light px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-gray-200">
    {courseLevelNames[level]}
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
