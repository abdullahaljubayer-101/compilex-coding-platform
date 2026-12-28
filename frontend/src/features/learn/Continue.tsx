import { lessonQuizXp, type CourseSummary, type Learning, type NextLesson } from "@compilex/shared";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useMe } from "@/api/me";
import { Meter } from "@/components/Meter";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { count, lessonPath } from "./describe";

/** The next step for whoever looks at the page. Nobody sees an empty box here. */
export function Continue({ learning: { courses, next } }: { learning: Learning }) {
  const { user } = useMe();
  const ready = courses.filter(({ lessons }) => lessons > 0);
  const lessons = ready.reduce((sum, course) => sum + course.lessons, 0);
  const passed = ready.reduce((sum, course) => sum + course.passed, 0);
  // Without a started course, the first one that is not finished.
  const suggested = ready.find((course) => course.passed < course.lessons);

  return (
    <Panel aria-labelledby="continue" className="mb-12 grid gap-8 sm:p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:p-8">
      {next ? (
        <GoOn next={next} course={courses.find(({ slug }) => slug === next.course.slug)!} />
      ) : suggested ? (
        <Step title={passed > 0 ? "Go on with another course" : "Start here"} text={suggested.summary}>
          <Button asChild>
            <Link to={`/learn/course/${suggested.slug}`}>
              {suggested.title} <ArrowRight aria-hidden />
            </Link>
          </Button>
        </Step>
      ) : (
        <Step title="You have finished every course" text="The other courses are not written yet. Until they are, use what you know on real problems.">
          <Button asChild>
            <Link to="/practice?tab=recommended">
              Find a problem <ArrowRight aria-hidden />
            </Link>
          </Button>
        </Step>
      )}
      <div className="flex flex-col justify-center gap-3 border-compilex-gray-dark max-lg:border-t max-lg:pt-6 lg:border-l lg:pl-8">
        {user ? (
          <>
            <p className="font-medium">
              {passed} of {count(lessons, "lesson")} passed
            </p>
            <Meter part={passed / lessons} />
          </>
        ) : (
          <p className="font-medium">Everyone can read the lessons</p>
        )}
        <p className="text-sm leading-6 text-muted-foreground">{describeReader(user?.role)}</p>
        <p className="text-sm leading-6 text-muted-foreground">
          Want to see how sorting and searching work? <TextLink to="/visualizer">Open the visualizer</TextLink>
        </p>
      </div>
    </Panel>
  );
}

function describeReader(role: "learner" | "employer" | "admin" | undefined): string {
  if (!role) return "To check your answers in a quiz and to keep your progress, open the demo with one click or sign in.";
  if (role === "learner") return `The first time you pass a quiz, you get ${lessonQuizXp} XP, and the day counts for your streak.`;
  return "Your progress is kept, but points, streaks and badges belong to learners.";
}

const GoOn = ({ next, course }: { next: NextLesson; course: CourseSummary }) => (
  <Step
    title={`${next.number === 1 ? "Start" : "Go on"} with ${course.title}`}
    text={`Lesson ${next.number} of ${course.lessons}: ${next.title}. It takes about ${next.minutes} minutes.`}
  >
    <Button asChild>
      <Link to={lessonPath(course.slug, next.slug)}>
        {next.number === 1 ? "Open the first lesson" : "Continue"} <ArrowRight aria-hidden />
      </Link>
    </Button>
  </Step>
);

const Step = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <div className="space-y-4">
    <h2 id="continue" className="text-xl font-semibold text-balance">
      {title}
    </h2>
    <p className="leading-7 text-gray-300">{text}</p>
    {children}
  </div>
);
