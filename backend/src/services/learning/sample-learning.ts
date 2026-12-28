import { lessonQuizXp } from "@compilex/shared";
import type { Enrollment, PassedLesson } from "../../ports/learning-repository.ts";
import type { Submission } from "../../ports/submission-repository.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";
import { beginners, chance, historyDays, recentMoment } from "../people/samples.ts";
import { library } from "./library.ts";

const day = 24 * 60 * 60_000;
/** Whoever has solved less than this has no lessons either, so the lowest totals on the leaderboard stay as low as they are. */
const solvedBeforeLearning = 4;
/** These parts of the others take courses, and follow a whole path. */
const learners = 0.8;
const followers = 0.4;
/** Where their courses stand in the list, seen from the first one. Everybody takes two or three. */
const courseSteps = [0, 1, 3];
/** How many lessons they have passed, one after the other. So every course has people at the start, in the middle and at the end. */
const progress = [5, 3, 1, 4, 2, 5, 0];

interface SampleLearning {
  enrollments: Enrollment[];
  passed: PassedLesson[];
  xp: XpEvent[];
}

/**
 * The courses of the sample people. They pass the real lessons in their order: some have only begun, some are in the
 * middle, and some have finished. Like everything about them, it follows only from their names and the date.
 */
export function describeSampleLearning(people: NewUser[], submissions: Submission[], now: Date): SampleLearning {
  const courses = library.courses.filter(({ lessons }) => lessons.length > 0);
  const learning: SampleLearning = { enrollments: [], passed: [], xp: [] };

  function take(person: NewUser, courseSlug: string, startedAt: Date, times: Date[]): void {
    const userId = person.id;
    learning.enrollments.push({ userId, type: "course", slug: courseSlug, createdAt: startedAt });
    const { lessons } = library.findCourse(courseSlug);
    for (const [index, passedAt] of times.entries()) {
      const lesson = lessons[index]!.slug;
      learning.passed.push({ userId, course: courseSlug, lesson, passedAt });
      learning.xp.push({ userId, reason: "lesson_quiz", ref: `${courseSlug}/${lesson}`, amount: lessonQuizXp, createdAt: passedAt });
    }
  }

  for (const [index, person] of people.filter(({ role }) => role === "learner").entries()) {
    const { id: userId, username, createdAt } = person;
    const beginner = beginners.get(username);
    if (beginner) {
      const times = Array.from({ length: beginner.quizzes }, (_, quiz) => recentMoment(person, `quiz ${quiz}`, now));
      const [first, ...others] = times.toSorted((a, b) => a.getTime() - b.getTime());
      if (first) take(person, courses[0]!.slug, first, [first, ...others]);
      continue;
    }
    const solved = submissions.filter((submission) => submission.userId === userId).length;
    if (solved < solvedBeforeLearning || chance(username, "learns") > learners) continue;

    const activeTime = Math.min(historyDays * day, now.getTime() - createdAt.getTime());
    const wantedCourses = courseSteps.slice(0, chance(username, "courses") < 0.5 ? 2 : 3).map((step) => courses[(index + step) % courses.length]!);
    const started = [...new Set(wantedCourses)].map(({ slug, lessons }, place) => {
      const startedAt = now.getTime() - (0.1 + 0.9 * chance(username, slug, "start")) * activeTime;
      const wanted = Math.min(lessons.length, progress[(Math.floor(index / courses.length) + 2 * place) % progress.length]!);
      // From the start until now, and never two at the same time.
      const times = lessons.slice(0, wanted).map((lesson, passed) => {
        const part = (passed + chance(username, slug, lesson.slug)) / wanted;
        return new Date(startedAt + part * (now.getTime() - startedAt));
      });
      return { slug, startedAt: new Date(startedAt), times };
    });
    for (const { slug, startedAt, times } of started) take(person, slug, startedAt, times);

    const path = library.paths.find((path) => path.courses.includes(started[0]!.slug));
    if (path && chance(username, "path") < followers) {
      learning.enrollments.push({ userId, type: "path", slug: path.slug, createdAt: started[0]!.startedAt });
    }
  }
  return learning;
}
