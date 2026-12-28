import { lessonQuizXp } from "@compilex/shared";
import type { Enrollment, PassedLesson } from "../../ports/learning-repository.ts";
import type { Submission } from "../../ports/submission-repository.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";
import { beginners, chance, historyDays, recentMoment } from "../people/samples.ts";
import { library } from "./library.ts";

const day = 24 * 60 * 60_000;
/** Whoever has solved less than this has no lessons either, so the lowest totals on the leaderboard stay as low as they are. */
const solvedBeforeLearning = 3;
/** These parts of the others take courses, and follow a whole path. */
const learners = 0.75;
const followers = 0.4;
/** This part of those who finish a course begins another one. */
const goingOn = 0.6;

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
  const ready = library.courses.filter(({ lessons }) => lessons.length > 0);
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

  for (const person of people.filter(({ role }) => role === "learner")) {
    const { id: userId, username, createdAt } = person;
    const beginner = beginners.get(username);
    if (beginner) {
      const times = Array.from({ length: beginner.quizzes }, (_, index) => recentMoment(person, `quiz ${index}`, now));
      const [first, ...others] = times.toSorted((a, b) => a.getTime() - b.getTime());
      if (first) take(person, ready[0]!.slug, first, [first, ...others]);
      continue;
    }
    const solved = submissions.filter((submission) => submission.userId === userId).length;
    if (solved < solvedBeforeLearning || chance(username, "learns") > learners) continue;

    const activeDays = Math.min(historyDays, (now.getTime() - createdAt.getTime()) / day);
    const order = chance(username, "first course") < 0.6 ? ready : ready.toReversed();
    let time = now.getTime() - chance(username, "starts learning") * activeDays * day;
    if (chance(username, "path") < followers) {
      const path = library.paths.find(({ courses }) => courses.includes(order[0]!.slug))!;
      learning.enrollments.push({ userId, type: "path", slug: path.slug, createdAt: new Date(time) });
    }
    for (const { slug, lessons } of order) {
      const startedAt = new Date(time);
      const wanted = Math.floor(chance(username, slug, "lessons") * (lessons.length + 3));
      const times: Date[] = [];
      for (const lesson of lessons.slice(0, wanted)) {
        time += (0.2 + chance(username, slug, lesson.slug) * 2.5) * day;
        if (time <= now.getTime()) times.push(new Date(time));
      }
      take(person, slug, startedAt, times);
      if (times.length < lessons.length || chance(username, "another course") > goingOn) break;
    }
  }
  return learning;
}
