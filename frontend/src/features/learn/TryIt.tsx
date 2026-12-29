import { algorithmNames, type LessonDetails } from "@compilex/shared";
import { Code, Play } from "lucide-react";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { DifficultyBadge } from "@/features/practice/ProblemBadges";

/** Where a reader can use what the text has shown. */
export function TryIt({ practice, watch }: Pick<LessonDetails, "practice" | "watch">) {
  if (practice.length + watch.length === 0) return null;
  return (
    <Panel aria-labelledby="try-it" className="space-y-4">
      <h2 id="try-it" className="text-xl font-semibold">
        Try it yourself
      </h2>
      <ul className="space-y-3">
        {watch.map((algorithm) => (
          <li key={algorithm} className="flex gap-3">
            <Play className="mt-1 size-4 shrink-0 text-compilex-red-light" aria-hidden />
            <TextLink to={`/visualizer?algorithm=${algorithm}`}>Watch {algorithmNames[algorithm]} step by step</TextLink>
          </li>
        ))}
        {practice.map(({ slug, title, difficulty }) => (
          <li key={slug} className="flex gap-3">
            <Code className="mt-1 size-4 shrink-0 text-compilex-red-light" aria-hidden />
            <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <TextLink to={`/practice/problem/${slug}`}>Solve {title}</TextLink>
              <DifficultyBadge difficulty={difficulty} />
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
