import type { ContentType } from "@compilex/shared";
import type { Course, Lesson } from "../../../content/courses/course.ts";
import type { Problem } from "../../../content/problems/problem.ts";
import type { Tutorial } from "../../../content/tutorials/tutorial.ts";
import { AppError } from "../../app-error.ts";
import { everyonesContent, type ContentEdit, type ContentEditRepository } from "../../ports/content-edit-repository.ts";
import { liveWorkspace, type Scope, type WorkspaceId } from "../../ports/scope.ts";
import { library } from "../learning/library.ts";
import type { Catalog } from "../practice/catalog.ts";
import { mapCourse, mapLesson, mapProblem, mapTutorial, type OnText } from "./fields.ts";

/** The content as one reader sees it: the files with the changes of the admins on top. */
export interface ContentView {
  /** Without the hidden ones. */
  readonly problems: readonly Problem[];
  readonly courses: readonly Course[];
  readonly tutorials: readonly Tutorial[];
  /** Everything here throws when there is no such thing, or when it is hidden. */
  findProblem(slug: string): Problem;
  findCourse(slug: string): Course;
  findLesson(course: Course, slug: string): Lesson;
  findTutorial(slug: string): Tutorial;
  /** Also when it is hidden. For what stays, like the challenge of this week. */
  findAnyProblem(slug: string): Problem;
}

export interface ContentViews {
  of(scope: Scope): Promise<ContentView>;
}

/** What real admins change is there for everyone. A demo visit has its own changes on top of that. */
export function editsThatCount({ writes }: Pick<Scope, "writes">): WorkspaceId[] {
  return writes === null || writes === liveWorkspace ? [everyonesContent] : [everyonesContent, writes];
}

/** For the name of a lesson in one word. */
export const lessonSlug = (course: string, lesson: string) => `${course}.${lesson}`;

export function createContentViews(catalog: Pick<Catalog, "all">, contentEdits: ContentEditRepository): ContentViews {
  return {
    async of(scope) {
      const layers = editsThatCount(scope);
      const edits = await contentEdits.list(layers);
      const editsOf = (type: ContentType, slug: string) => sortLayers(edits, layers, type, slug);
      const apply = <T>(type: ContentType, slug: string, original: T, map: (original: T, onText: OnText) => T): T => {
        const own = editsOf(type, slug);
        return own.length === 0 ? original : map(original, ({ key }, text) => editedText(own, key, text));
      };

      const allProblems = catalog.all.map((problem) => apply("problem", problem.slug, problem, mapProblem));
      const problems = allProblems.filter(({ slug }) => !isHidden(editsOf("problem", slug)));
      const courses = library.courses.map((course) => ({
        ...apply("course", course.slug, course, mapCourse),
        lessons: course.lessons.map((lesson) => apply("lesson", lessonSlug(course.slug, lesson.slug), lesson, mapLesson)),
      }));
      const tutorials = library.tutorials
        .filter(({ slug }) => !isHidden(editsOf("tutorial", slug)))
        .map((tutorial) => apply("tutorial", tutorial.slug, tutorial, mapTutorial));

      return {
        ...{ problems, courses, tutorials },
        findProblem: (slug) => findIn(problems, slug, "This problem does not exist."),
        findAnyProblem: (slug) => findIn(allProblems, slug, "This problem does not exist."),
        findCourse: (slug) => findIn(courses, slug, "This course does not exist."),
        findLesson: ({ lessons }, slug) => findIn(lessons, slug, "This lesson does not exist."),
        findTutorial: (slug) => findIn(tutorials, slug, "This tutorial does not exist."),
      };
    },
  };
}

function findIn<T extends { slug: string }>(entries: readonly T[], slug: string, message: string): T {
  const found = entries.find((entry) => entry.slug === slug);
  if (!found) throw new AppError("not_found", message);
  return found;
}

/** The own layer comes last, because it wins. */
export const sortLayers = (edits: ContentEdit[], layers: WorkspaceId[], type: ContentType, slug: string) =>
  layers.flatMap((layer) => edits.filter((edit) => edit.workspaceId === layer && edit.type === type && edit.slug === slug));

/** An edit counts only as long as the text of the file is still the one that the admin has changed. */
export function editedText(edits: ContentEdit[], key: string, original: string): string {
  return edits.reduce((text, { texts }) => {
    const edit = texts[key];
    return edit?.was === original ? edit.now : text;
  }, original);
}

export const isHidden = (edits: ContentEdit[]) => edits.at(-1)?.isHidden ?? false;
