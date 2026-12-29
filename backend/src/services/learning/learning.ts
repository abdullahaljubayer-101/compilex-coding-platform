import type {
  Content,
  CourseDetails,
  CourseSummary,
  Learning,
  LessonDetails,
  NextLesson,
  TutorialDetails,
  TutorialSummary,
} from "@compilex/shared";
import type { Course, Lesson, Section } from "../../../content/courses/course.ts";
import type { Step, Tutorial } from "../../../content/tutorials/tutorial.ts";
import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Enrollment, EnrollmentType, PassedLesson } from "../../ports/learning-repository.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf } from "../days.ts";
import type { Limiter } from "../limiter.ts";
import type { ContentView, ContentViews } from "../content/views.ts";
import { library } from "./library.ts";

/** The learning pages, and what somebody starts or saves on them. Everything can be read by everyone. */
export interface LearningService {
  overview(scope: Scope, reader: User | null): Promise<Learning>;
  course(scope: Scope, reader: User | null, slug: string): Promise<CourseDetails>;
  /** With the questions, but without the right answers. */
  lesson(scope: Scope, reader: User | null, course: string, lesson: string): Promise<LessonDetails>;
  tutorial(scope: Scope, reader: User | null, slug: string): Promise<TutorialDetails>;
  setEnrolled(scope: Scope, user: User, type: EnrollmentType, slug: string, isEnrolled: boolean): Promise<void>;
  setSaved(scope: Scope, user: User, type: SavedType, slug: string, isSaved: boolean): Promise<void>;
}

export type SavedType = "course" | "tutorial";

interface Parts {
  content: ContentViews;
  repositories: Pick<Repositories, "learning" | "bookmarks">;
  limiter: Limiter;
  clock: Clock;
}

/** What the reader has done. All empty for a signed-out visitor. */
interface Progress {
  enrollments: Enrollment[];
  passed: PassedLesson[];
  saved: Record<SavedType, string[]>;
}

const learnersShown = 5;

export function createLearningService({ content, repositories: { learning, bookmarks }, limiter, clock }: Parts): LearningService {
  async function progressOf(reader: User | null): Promise<Progress> {
    if (!reader) return { enrollments: [], passed: [], saved: { course: [], tutorial: [] } };
    const [enrollments, passed, course, tutorial] = await Promise.all([
      learning.enrollments(reader.id),
      learning.passed(reader.id),
      bookmarks.list(reader.id, "course"),
      bookmarks.list(reader.id, "tutorial"),
    ]);
    return { enrollments, passed, saved: { course, tutorial } };
  }

  /** An admin can hide a problem that a lesson names. */
  const problemsOf = ({ problems }: ContentView, { practice = [] }: Lesson | Tutorial) =>
    practice.flatMap((name) => {
      const problem = problems.find(({ slug }) => slug === name);
      return problem ? [{ slug: name, title: problem.title, difficulty: problem.difficulty }] : [];
    });

  return {
    async overview(scope, reader) {
      const [view, progress, learners] = await Promise.all([content.of(scope), progressOf(reader), learning.countLearners(scope, reader?.id ?? null)]);
      return {
        paths: library.paths.map((path) => ({ ...path, isEnrolled: isEnrolled(progress, "path", path.slug) })),
        courses: view.courses.map((course) => summarize(course, progress, learners)),
        tutorials: view.tutorials.map((tutorial) => summarizeTutorial(tutorial, progress.saved.tutorial)),
        next: startedCourses(view, progress)
          .map((course) => nextIn(course, progress))
          .find((next) => next !== null) ?? null,
      };
    },

    async course(scope, reader, slug) {
      const course = (await content.of(scope)).findCourse(slug);
      const readerId = reader?.id ?? null;
      const [progress, learners, lastLearners] = await Promise.all([
        progressOf(reader),
        learning.countLearners(scope, readerId),
        learning.lastLearners(scope, readerId, slug, learnersShown),
      ]);
      return {
        ...summarize(course, progress, learners),
        goals: course.goals,
        plan: course.lessons.map((lesson) => ({
          ...{ slug: lesson.slug, title: lesson.title, summary: lesson.summary },
          minutes: library.minutesOf(lesson),
          passed: passedState(reader, progress.passed, course, lesson),
        })),
        next: nextIn(course, progress),
        paths: library.paths.filter(({ courses }) => courses.includes(slug)).map(nameOf),
        lastLearners: lastLearners.map(({ activeAt, ...person }) => ({ ...person, activeAt: activeAt.toISOString() })),
      };
    },

    async lesson(scope, reader, courseSlug, lessonSlug) {
      const view = await content.of(scope);
      const course = view.findCourse(courseSlug);
      const lesson = view.findLesson(course, lessonSlug);
      const index = course.lessons.indexOf(lesson);
      const [previous, following] = [course.lessons[index - 1], course.lessons[index + 1]];
      return {
        ...nameOf(lesson),
        course: nameOf(course),
        number: index + 1,
        of: course.lessons.length,
        minutes: library.minutesOf(lesson),
        sections: lesson.sections.map(({ title, content }) => ({ title, content: content.map(toPublic) })),
        quiz: lesson.quiz.map(({ prompt, code, options }) => ({
          prompt,
          code: code ? { language: code.language, text: code.text } : null,
          options: options.map(({ text }) => text),
        })),
        practice: problemsOf(view, lesson),
        watch: lesson.watch ?? [],
        passed: passedState(reader, reader ? await learning.passed(reader.id) : [], course, lesson),
        previous: previous ? nameOf(previous) : null,
        following: following ? nameOf(following) : null,
      };
    },

    async tutorial(scope, reader, slug) {
      const view = await content.of(scope);
      const tutorial = view.findTutorial(slug);
      const { result, writtenIn, versions, needs, sections } = tutorial;
      return {
        ...summarizeTutorial(tutorial, reader ? await bookmarks.list(reader.id, "tutorial") : []),
        ...{ result, writtenIn, versions, needs },
        sections: sections.map(({ title, content }) => ({ title, content: content.map(toPublic) })),
        practice: problemsOf(view, tutorial),
      };
    },

    async setEnrolled(scope, user, type, slug, shouldBeEnrolled) {
      if (type === "course") library.findCourse(slug);
      if (type === "path" && !library.paths.some((path) => path.slug === slug)) {
        throw new AppError("not_found", "This learning path does not exist.");
      }
      await limiter.take(limits.savesPerUser, user.id);
      if (shouldBeEnrolled) await learning.enroll(scope, { userId: user.id, type, slug, createdAt: clock() });
      else await learning.leave(user.id, type, slug);
    },

    async setSaved(scope, user, type, slug, isSaved) {
      if (type === "course") library.findCourse(slug);
      else (await content.of(scope)).findTutorial(slug);
      await limiter.take(limits.savesPerUser, user.id);
      if (isSaved) await bookmarks.add(user.id, type, slug, clock());
      else await bookmarks.remove(user.id, type, slug);
    },
  };
}

/** Everything but what only the tests need to know. */
function toPublic(part: Section["content"][number] | Step): Content[number] {
  if (typeof part === "string") return part;
  if ("pictures" in part) {
    return { pictures: part.pictures.map(({ breaks: _, isLive = false, ...picture }) => ({ ...picture, isLive })) };
  }
  if (!("keepsRunning" in part)) return part;
  const { keepsRunning: _, ...commands } = part;
  return commands;
}

const nameOf = ({ slug, title }: { slug: string; title: string }) => ({ slug, title });

const isEnrolled = ({ enrollments }: Progress, type: EnrollmentType, slug: string) =>
  enrollments.some((entry) => entry.type === type && entry.slug === slug);

/** A passed lesson counts only as long as the lesson is there. */
const isPassed = (passed: PassedLesson[], course: Course, lesson: Lesson) =>
  passed.some((entry) => entry.course === course.slug && entry.lesson === lesson.slug);

function summarize(course: Course, progress: Progress, learners: Map<string, number>): CourseSummary {
  const { slug, title, level, tags, summary, lessons } = course;
  return {
    ...{ slug, title, level, tags, summary },
    lessons: lessons.length,
    minutes: lessons.reduce((sum, lesson) => sum + library.minutesOf(lesson), 0),
    learners: learners.get(slug) ?? 0,
    passed: lessons.filter((lesson) => isPassed(progress.passed, course, lesson)).length,
    isEnrolled: isEnrolled(progress, "course", slug),
    isSaved: progress.saved.course.includes(slug),
  };
}

const summarizeTutorial = (tutorial: Tutorial, saved: string[]): TutorialSummary => {
  const { slug, title, summary, tags } = tutorial;
  return { slug, title, summary, tags, minutes: library.minutesOfTutorial(tutorial), isSaved: saved.includes(slug) };
};

/** The courses that somebody has started, the last active one first, and then those of the started paths in their order. */
function startedCourses({ courses }: ContentView, { enrollments, passed }: Progress): Course[] {
  const activeAt = ({ slug, createdAt }: Enrollment) =>
    Math.max(createdAt.getTime(), ...passed.filter(({ course }) => course === slug).map(({ passedAt }) => passedAt.getTime()));
  const own = enrollments
    .filter(({ type }) => type === "course")
    .toSorted((a, b) => activeAt(b) - activeAt(a))
    .map(({ slug }) => slug);
  const fromPaths = enrollments
    .filter(({ type }) => type === "path")
    .flatMap(({ slug }) => library.paths.find((path) => path.slug === slug)?.courses ?? []);
  return [...new Set([...own, ...fromPaths])].flatMap((slug) => courses.find((course) => course.slug === slug) ?? []);
}

function nextIn(course: Course, { passed }: Progress): NextLesson | null {
  const index = course.lessons.findIndex((lesson) => !isPassed(passed, course, lesson));
  const lesson = course.lessons[index];
  return lesson ? { ...nameOf(lesson), course: nameOf(course), number: index + 1, minutes: library.minutesOf(lesson) } : null;
}

function passedState(reader: User | null, passed: PassedLesson[], course: Course, lesson: Lesson): LessonDetails["passed"] {
  const found = passed.find((entry) => entry.course === course.slug && entry.lesson === lesson.slug);
  // Nobody can pass anything before the account is there.
  return reader && found ? { on: dayOf(found.passedAt), isSample: found.passedAt < reader.createdAt } : null;
}
