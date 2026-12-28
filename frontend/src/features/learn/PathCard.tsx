import type { CourseSummary, PathSummary } from "@compilex/shared";
import { CircleCheck, CircleDashed, Hammer } from "lucide-react";
import { Link, useLocation } from "react-router";
import { messageOf } from "@/api/client";
import { useEnroll } from "@/api/learning";
import { useMe } from "@/api/me";
import { Meter } from "@/components/Meter";
import { TextButton, TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { withNext } from "@/lib/next-path";
import { count } from "./describe";
import { LevelLabel } from "./labels";

/** Several courses in a good order, with the own way through them. */
export function PathCard({ path, courses }: { path: PathSummary; courses: CourseSummary[] }) {
  const { slug, title, level, summary, isEnrolled } = path;
  const steps = path.courses.flatMap((wanted) => courses.find((course) => course.slug === wanted) ?? []);
  const ready = steps.filter(({ lessons }) => lessons > 0);
  const lessons = ready.reduce((sum, course) => sum + course.lessons, 0);
  const passed = ready.reduce((sum, course) => sum + course.passed, 0);
  const next = ready.find((course) => course.passed < course.lessons);

  return (
    <li className="flex flex-col gap-5 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5 sm:p-6">
      <div className="space-y-3">
        <LevelLabel level={level} />
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="text-gray-300">{summary}</p>
      </div>
      <ol className="flex-1 space-y-3">
        {steps.map((course) => (
          <Step key={course.slug} course={course} />
        ))}
      </ol>
      {ready.length < steps.length && (
        <p className="text-sm text-muted-foreground">
          {ready.length} of {count(steps.length, "course")} {ready.length === 1 ? "is" : "are"} ready. The others are not written yet.
        </p>
      )}
      {passed > 0 && (
        <div className="space-y-2">
          <Meter part={passed / lessons} />
          <p className="text-sm text-gray-300">
            {passed} of the {lessons} ready lessons passed
          </p>
        </div>
      )}
      <Actions slug={slug} title={title} isEnrolled={isEnrolled} next={next} />
    </li>
  );
}

function Step({ course: { slug, title, lessons, passed } }: { course: CourseSummary }) {
  const [Icon, state] =
    lessons === 0
      ? [Hammer, "Not ready yet"]
      : passed === lessons
        ? [CircleCheck, "Finished"]
        : [CircleDashed, passed > 0 ? `${passed} of ${lessons} lessons passed` : count(lessons, "lesson")];
  return (
    <li className="flex gap-3">
      <Icon className={state === "Finished" ? "mt-0.5 size-5 shrink-0 text-emerald-400" : "mt-0.5 size-5 shrink-0 text-gray-400"} aria-hidden />
      <div className="min-w-0">
        <TextLink to={`/learn/course/${slug}`}>{title}</TextLink>
        <p className="text-sm text-muted-foreground">{state}</p>
      </div>
    </li>
  );
}

interface ActionsProps extends Pick<PathSummary, "slug" | "title" | "isEnrolled"> {
  next: CourseSummary | undefined;
}

function Actions({ slug, title, isEnrolled, next }: ActionsProps) {
  const { me, user } = useMe();
  const location = useLocation();
  const enroll = useEnroll("path", slug);

  if (!me) return <div className="h-10" />;
  if (!user) {
    return (
      <Button asChild variant="outline">
        <Link to={withNext("/demo", location)}>
          Start in the demo
          <ForReaders title={title} />
        </Link>
      </Button>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {isEnrolled ? (
          <>
            {next ? (
              <Button asChild>
                <Link to={`/learn/course/${next.slug}`}>
                  Go on
                  <ForReaders title={title} />
                </Link>
              </Button>
            ) : (
              <p className="text-sm text-emerald-300">You have finished everything that is ready.</p>
            )}
            <TextButton className="text-sm" onClick={() => !enroll.isPending && enroll.mutate(false)}>
              Leave this path
              <ForReaders title={title} />
            </TextButton>
          </>
        ) : (
          <Button
            variant="outline"
            aria-disabled={enroll.isPending}
            onClick={() => !enroll.isPending && enroll.mutate(true)}
          >
            Start this path
            <ForReaders title={title} />
          </Button>
        )}
      </div>
      {enroll.error && (
        <p role="alert" className="text-sm text-compilex-red-light">
          {messageOf(enroll.error)}
        </p>
      )}
    </div>
  );
}

/** The same button stands on every path, so a screen reader also hears which path it belongs to. */
const ForReaders = ({ title }: { title: string }) => <span className="sr-only">: {title}</span>;
