import type { Course, Lesson, Section } from "../../../content/courses/course.ts";
import { courses, paths, tutorials } from "../../../content/courses/index.ts";
import { AppError } from "../../app-error.ts";
import type { PassedLesson } from "../../ports/learning-repository.ts";

/** Reading code takes longer than reading a story. */
const wordsPerMinute = 100;
const minutesPerQuestion = 1;

type Passed = Pick<PassedLesson, "course" | "lesson" | "passedAt">;

function wordsOf(part: Section["content"][number]): string[] {
  if (typeof part === "string") return [part];
  return "pictures" in part ? part.pictures.map(({ caption }) => caption) : [part.code];
}

/** All courses, lessons and paths. The lessons hold the right answers, so nothing of them goes out without a selection. */
export const library = {
  courses,
  paths,
  tutorials,

  findCourse(slug: string): Course {
    const course = courses.find((known) => known.slug === slug);
    if (!course) throw new AppError("not_found", "This course does not exist.");
    return course;
  },

  findLesson(course: Course, slug: string): Lesson {
    const lesson = course.lessons.find((known) => known.slug === slug);
    if (!lesson) throw new AppError("not_found", "This lesson does not exist.");
    return lesson;
  },

  /** How long a lesson takes: our guess from the number of its words, and some time for the quiz. */
  minutesOf({ sections, quiz }: Lesson): number {
    const texts = sections.flatMap(({ content }) => content.flatMap(wordsOf));
    const words = texts.join(" ").split(/\s+/).length;
    return Math.round(words / wordsPerMinute) + quiz.length * minutesPerQuestion;
  },

  /** The courses of which somebody has passed every lesson, the oldest first. `passed` has the oldest first too. */
  finished(passed: readonly Passed[]): { slug: string; finishedAt: Date }[] {
    return courses
      .flatMap(({ slug, lessons }) => {
        const missing = new Set(lessons.map((lesson) => lesson.slug));
        const last = passed.find((entry) => entry.course === slug && missing.delete(entry.lesson) && missing.size === 0);
        return last ? { slug, finishedAt: last.passedAt } : [];
      })
      .toSorted((a, b) => a.finishedAt.getTime() - b.finishedAt.getTime());
  },
};
