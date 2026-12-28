import type { CourseSummary } from "@compilex/shared";
import { BookOpen, Clock, Users } from "lucide-react";
import { Link } from "react-router";
import { Meter } from "@/components/Meter";
import { count } from "./describe";
import { LevelLabel, NotReadyLabel, Tags } from "./labels";
import { SaveButton } from "./SaveButton";

export function CourseCard({ course }: { course: CourseSummary }) {
  const { slug, title, level, tags, summary, lessons, minutes, learners, passed, isEnrolled } = course;
  const isReady = lessons > 0;
  return (
    <li className="relative flex flex-col gap-4 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5 transition-colors focus-within:border-compilex-red-light hover:border-compilex-red-light">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="text-lg leading-7 font-semibold">
            {/* The link covers the whole card. The button for saving lies above it. */}
            <Link
              to={`/learn/course/${slug}`}
              className="rounded-sm text-white after:absolute after:inset-0 after:rounded-xl focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </Link>
          </h3>
          {isReady && <p className="text-sm text-muted-foreground">CompileX Team</p>}
        </div>
        <div className="relative -mt-1.5 -mr-2 shrink-0">
          <SaveButton course={course} />
        </div>
      </div>
      <p className="flex-1 text-gray-300">{summary}</p>
      <div className="flex flex-wrap items-center gap-2">
        <LevelLabel level={level} />
        {!isReady && <NotReadyLabel />}
      </div>
      <Tags tags={tags} />
      {isReady && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <BookOpen className="size-4" aria-hidden /> {count(lessons, "lesson")}
          </li>
          <li className="flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden /> About {minutes} minutes
          </li>
          <li className="flex items-center gap-1.5">
            <Users className="size-4" aria-hidden /> {count(learners, "learner")}
          </li>
        </ul>
      )}
      {(isEnrolled || passed > 0) && isReady && (
        <div className="space-y-2">
          <Meter part={passed / lessons} />
          <p className="text-sm text-gray-300">{passed === lessons ? "Finished" : `${passed} of ${count(lessons, "lesson")} passed`}</p>
        </div>
      )}
    </li>
  );
}
