import type { CourseDetails } from "@compilex/shared";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ApiError, messageOf } from "@/api/client";
import { useCourse, useEnroll } from "@/api/learning";
import { useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Meter } from "@/components/Meter";
import { Loading, Page } from "@/components/Page";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { TextButton, TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatAgo } from "@/lib/dates";
import { withNext } from "@/lib/next-path";
import { count, lessonPath } from "./describe";
import { LevelLabel, NotReadyLabel, PassedMark, Tags } from "./labels";
import { NotFoundHere } from "./NotFoundHere";
import { SaveButton } from "./SaveButton";

export default function CoursePage() {
  const { slug = "" } = useParams();
  const { data, error, refetch } = useCourse(slug);
  const isUnknown = error instanceof ApiError && error.code === "not_found";
  return (
    <Page title={data?.title ?? "Course"}>
      <div className="mx-auto max-w-6xl">
        <TextLink to="/learn?tab=courses" className="mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Courses
        </TextLink>
        {data && <Course course={data} />}
        {!data && !error && <Loading what="the course" />}
        {!data && isUnknown && <NotFoundHere what="course" />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

function Course({ course }: { course: CourseDetails }) {
  const isReady = course.lessons > 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <Panel className="space-y-5">
          <Heading course={course} />
          {isReady ? <Actions course={course} /> : <NotReady title={course.title} />}
        </Panel>
        {isReady && <Plan course={course} />}
      </div>
      <div className="space-y-6">
        {isReady && <Goals goals={course.goals} />}
        <Learners course={course} />
        <Paths paths={course.paths} />
      </div>
    </div>
  );
}

function Heading({ course }: { course: CourseDetails }) {
  const { title, level, tags, summary, lessons, minutes } = course;
  return (
    <header className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold text-balance md:text-3xl">{title}</h1>
          <p className="text-sm text-muted-foreground">Written by the CompileX Team</p>
        </div>
        <SaveButton course={course} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <LevelLabel level={level} />
        {lessons > 0 ? (
          <>
            <span className="flex items-center gap-1.5">
              <BookOpen className="size-4" aria-hidden /> {count(lessons, "lesson")}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> About {minutes} minutes
            </span>
          </>
        ) : (
          <NotReadyLabel />
        )}
      </div>
      <p className="leading-7 text-gray-300">{summary}</p>
      <Tags tags={tags} />
    </header>
  );
}

const NotReady = ({ title }: { title: string }) => {
  return (
    <div className="space-y-4 border-t border-compilex-gray-dark pt-5">
      <p className="leading-7">
        Nobody has written the lessons of {title} yet, so you cannot start this course. You can save it with the bookmark and look again later.
      </p>
      <Button asChild>
        <Link to="/learn?tab=courses">See the courses that are ready</Link>
      </Button>
    </div>
  );
};

/** What the reader can do next. It depends on who that is and how far they are. */
function Actions({ course }: { course: CourseDetails }) {
  const { me, user } = useMe();
  const location = useLocation();
  const navigate = useNavigate();
  const { slug, title, lessons, passed, next, isEnrolled } = course;
  const enroll = useEnroll("course", slug);

  if (!me) return <div className="h-10" />;
  if (!user) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to={lessonPath(slug, next!.slug)}>
              Read the first lesson <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={withNext("/demo", location)}>Try the demo</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Everyone can read the lessons. The demo also checks your answers and keeps your progress. It needs no account.
        </p>
      </div>
    );
  }

  const start = () => enroll.mutate(true, { onSuccess: () => void navigate(lessonPath(slug, next!.slug)) });
  return (
    <div className="space-y-4">
      {(isEnrolled || passed > 0) && (
        <div className="space-y-2">
          <Meter part={passed / lessons} />
          <p className="text-sm text-gray-300">
            {next ? `${passed} of ${count(lessons, "lesson")} passed` : "You have passed every lesson of this course. Well done!"}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {!next && (
          <Button asChild>
            <Link to="/practice?tab=recommended">
              Use it on a real problem <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
        {next && isEnrolled && (
          <Button asChild>
            <Link to={lessonPath(slug, next.slug)}>
              {next.number === 1 ? "Open the first lesson" : `Go on with lesson ${next.number}`} <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
        {next && !isEnrolled && (
          <Button aria-disabled={enroll.isPending} onClick={() => !enroll.isPending && start()}>
            {passed > 0 ? "Go on with this course" : "Start this course"} <ArrowRight aria-hidden />
          </Button>
        )}
        {isEnrolled && (
          <TextButton className="text-sm" aria-label={`Leave the course ${title}`} onClick={() => !enroll.isPending && enroll.mutate(false)}>
            Leave this course
          </TextButton>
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

const Plan = ({ course: { slug, plan } }: { course: CourseDetails }) => (
  <Panel aria-labelledby="lessons" className="space-y-5">
    <h2 id="lessons" className="text-lg font-semibold">
      Lessons
    </h2>
    <ol className="space-y-3">
      {plan.map(({ slug: lesson, title, summary, minutes, passed }, index) => (
        <li
          key={lesson}
          className="relative flex gap-4 rounded-lg border border-compilex-gray-dark p-4 transition-colors focus-within:border-compilex-red-light hover:border-compilex-red-light"
        >
          <span
            aria-hidden
            className={
              passed
                ? "grid size-9 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-300"
                : "grid size-9 shrink-0 place-items-center rounded-full bg-compilex-gray-dark text-sm font-semibold"
            }
          >
            {passed ? <Check className="size-5" /> : index + 1}
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="font-semibold">
              <Link
                to={lessonPath(slug, lesson)}
                className="rounded-sm text-white after:absolute after:inset-0 after:rounded-lg focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {title}
              </Link>
            </h3>
            <p className="text-sm leading-6 text-gray-300">{summary}</p>
            <p className="text-sm text-muted-foreground">About {minutes} minutes, with a quiz</p>
            {passed && <PassedMark passed={passed} />}
          </div>
        </li>
      ))}
    </ol>
  </Panel>
);

const Goals = ({ goals }: { goals: string[] }) => (
  <Panel aria-labelledby="goals" className="space-y-4 sm:p-6">
    <h2 id="goals" className="text-lg font-semibold">
      Afterwards you can
    </h2>
    <ul className="space-y-3">
      {goals.map((goal) => (
        <li key={goal} className="flex gap-3 text-gray-300">
          <Check className="mt-1 size-4 shrink-0 text-emerald-400" aria-hidden /> {goal}
        </li>
      ))}
    </ul>
  </Panel>
);

function Learners({ course: { learners, lessons, lastLearners } }: { course: CourseDetails }) {
  if (learners === 0) return null;
  return (
    <Panel aria-labelledby="learners" className="space-y-4 sm:p-6">
      <h2 id="learners" className="text-lg font-semibold">
        {count(learners, "learner")}
      </h2>
      <ul className="space-y-4">
        {lastLearners.map(({ username, displayName, isSample, passed, activeAt }) => (
          <li key={username} className="flex items-center gap-3">
            <Initials name={displayName} className="size-9 text-xs" />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2">
                <TextLink to={`/people/${username}`} className="truncate no-underline hover:underline">
                  {displayName}
                </TextLink>
                {isSample && <SampleBadge />}
              </div>
              <p className="text-sm text-muted-foreground">
                {passed === lessons ? "Finished" : passed === 0 ? "Has just started" : `${passed} of ${lessons} lessons`},{" "}
                <time dateTime={activeAt}>{formatAgo(activeAt)}</time>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Paths({ paths }: { paths: CourseDetails["paths"] }) {
  if (paths.length === 0) return null;
  return (
    <Panel aria-labelledby="paths" className="space-y-3 sm:p-6">
      <h2 id="paths" className="text-lg font-semibold">
        Part of {count(paths.length, "path")}
      </h2>
      <ul className="space-y-2">
        {paths.map(({ slug, title }) => (
          <li key={slug}>
            <TextLink to="/learn">{title}</TextLink>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
