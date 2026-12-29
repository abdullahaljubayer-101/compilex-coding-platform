import type { Course, Lesson, Section } from "../../../content/courses/course.ts";
import { courses, paths } from "../../../content/courses/index.ts";
import { tutorials } from "../../../content/tutorials/index.ts";
import type { Step, Tutorial } from "../../../content/tutorials/tutorial.ts";
import { AppError } from "../../app-error.ts";
import type { PassedLesson } from "../../ports/learning-repository.ts";

/** Reading code takes longer than reading a story. */
const wordsPerMinute = 100;
const minutesPerQuestion = 1;

type Passed = Pick<PassedLesson, "course" | "lesson" | "passedAt">;

function wordsOf(part: Section["content"][number] | Step): string[] {
  if (typeof part === "string") return [part];
  return "pictures" in part ? part.pictures.map(({ caption }) => caption) : [part.code];
}

function minutesToRead(sections: { content: (Section["content"][number] | Step)[] }[]): number {
  const words = sections.flatMap(({ content }) => content.flatMap(wordsOf)).join(" ").split(/\s+/).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}

/** All courses, lessons, paths and tutorials. The lessons hold the right answers, so nothing of them goes out without a selection. */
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
    return minutesToRead(sections) + quiz.length * minutesPerQuestion;
  },

  findTutorial(slug: string): Tutorial {
    const tutorial = tutorials.find((known) => known.slug === slug);
    if (!tutorial) throw new AppError("not_found", "This tutorial does not exist.");
    return tutorial;
  },

  /** For reading. How long somebody needs for the steps depends on much more than the text. */
  minutesOfTutorial: ({ sections }: Tutorial): number => minutesToRead(sections),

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
