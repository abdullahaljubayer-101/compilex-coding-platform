import { randomUUID } from "node:crypto";
import {
  contentLimits,
  contentTypeSchema,
  lineSchema,
  textSchema,
  type AuditAction,
  type ContentEntry,
  type ContentField,
  type ContentItem,
  type ContentList,
  type ContentReset,
  type ContentTexts,
  type ContentType,
  type ContentVisibility,
} from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import { scopeOf } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import { everyonesContent, type ContentEdit } from "../../ports/content-edit-repository.ts";
import type { Database } from "../../ports/database.ts";
import type { WorkspaceId } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { library } from "../learning/library.ts";
import { countLoggedChange, type Limiter } from "../limiter.ts";
import type { Catalog } from "../practice/catalog.ts";
import type { WeeklyChallenges } from "../practice/weekly.ts";
import { mapCourse, mapLesson, mapProblem, mapTutorial, type FieldAbout, type OnText } from "./fields.ts";
import { editedText, editsThatCount, isHidden, lessonSlug, sortLayers } from "./views.ts";

/** Changing the texts of the site. A real admin does it for everyone, and a demo admin only for the own visit. */
export interface ContentAdminService {
  list(admin: User): Promise<ContentList>;
  read(admin: User, type: string, slug: string): Promise<ContentItem>;
  /** Each of these answers with what is there afterwards. */
  save(admin: User, type: string, slug: string, input: ContentTexts): Promise<ContentItem>;
  setHidden(admin: User, type: string, slug: string, input: ContentVisibility): Promise<ContentItem>;
  /** The texts of the files again, and shown. */
  reset(admin: User, type: string, slug: string, input: ContentReset): Promise<ContentItem>;
}

interface Parts {
  catalog: Catalog;
  weekly: WeeklyChallenges;
  database: Database;
  limiter: Limiter;
  clock: Clock;
}

/** One thing with texts, as it is in the files. */
interface Source {
  type: ContentType;
  slug: string;
  course: string | null;
  /** Calls `onText` for every text that can be changed. */
  read(onText: OnText): void;
}

/** Enough to try everything, and nobody fills the database with it. */
const maxEditsPerVisit = 20;
const maxTextPerVisit = 60_000;
const maxTextOfOne = 40_000;

export function createContentAdminService({ catalog, weekly, database, limiter, clock }: Parts): ContentAdminService {
  const { contentEdits } = database.repositories;
  const sources: Source[] = [
    ...catalog.all.map((problem): Source => ({
      ...{ type: "problem", slug: problem.slug, course: null },
      read: (onText) => void mapProblem(problem, onText),
    })),
    ...library.courses.flatMap((course): Source[] => [
      {
        ...{ type: "course", slug: course.slug, course: null },
        read: (onText) => void mapCourse(course, onText),
      },
      ...course.lessons.map((lesson): Source => ({
        ...{ type: "lesson", slug: lessonSlug(course.slug, lesson.slug), course: course.slug },
        read: (onText) => void mapLesson(lesson, onText),
      })),
    ]),
    ...library.tutorials.map((tutorial): Source => ({
      ...{ type: "tutorial", slug: tutorial.slug, course: null },
      read: (onText) => void mapTutorial(tutorial, onText),
    })),
  ];

  function findSource(type: string, slug: string): Source {
    const known = contentTypeSchema.safeParse(type).data;
    const source = sources.find((entry) => entry.type === known && entry.slug === slug);
    if (!source) throw new AppError("not_found", "This page does not exist.");
    return source;
  }

  const whyItMustStay = async ({ type, slug }: Source) =>
    type === "problem" && (await weekly.at(clock())).problemSlug === slug
      ? "This is the challenge of this week, so it can be hidden only when the week is over."
      : null;

  async function read(admin: User, source: Source): Promise<ContentItem> {
    const [edits, mustStay] = await Promise.all([contentEdits.list(editsThatCount(scopeOf(admin))), whyItMustStay(source)]);
    const state = stateOf(source, edits, ownWorkspace(admin));
    return {
      ...toEntry(state),
      fields: state.fields.map(({ inFile: _, ...field }) => field),
      canHide: canHide(source.type),
      mustStay,
    };
  }

  /** Every change of an admin goes this way, so it is always in the audit log. */
  async function change(admin: User, source: Source, seen: string | null, decide: (state: State) => Change): Promise<ContentItem> {
    await countLoggedChange(limiter, admin.id);
    const workspaceId = ownWorkspace(admin);

    await database.transaction(async (repositories) => {
      // Many requests of one visit wait for each other, so none can slip past the limits.
      if (isDemoUser(admin)) await repositories.users.lock(admin.id);
      const edits = await repositories.contentEdits.list(editsThatCount(scopeOf(admin)));
      const state = stateOf(source, edits, workspaceId);
      const { action, detail, texts, isHidden } = decide(state);
      const { before } = state;
      if ((before?.updatedAt.getTime() ?? null) !== (seen === null ? null : new Date(seen).getTime())) throw changedMeanwhile();
      if (isDemoUser(admin)) {
        const others = edits.filter((edit) => edit.workspaceId === workspaceId && edit !== before);
        if (!before && others.length >= maxEditsPerVisit) {
          throw new AppError("demo_limited", `A demo visit can change ${maxEditsPerVisit} pages. Bring one of them back to the original first.`);
        }
        if (Object.keys(texts).length > 0 && sizeOf([...others.map((edit) => edit.texts), texts]) > maxTextPerVisit) {
          throw new AppError("demo_limited", `A demo visit can save ${maxTextPerVisit.toLocaleString("en")} characters. Bring a page back to the original first.`);
        }
      }

      const key = { workspaceId, type: source.type, slug: source.slug };
      const isOriginal = Object.keys(texts).length === 0 && isHidden === state.isHiddenBefore;
      if (isOriginal && !before) return;
      // The time says which edit somebody has read, so two of them never have the same one.
      const updatedAt = new Date(Math.max(clock().getTime(), (before?.updatedAt.getTime() ?? 0) + 1));
      const isSaved =
        isOriginal && before
          ? await repositories.contentEdits.remove(key, before.updatedAt)
          : await repositories.contentEdits.save({ ...key, texts, isHidden, editedBy: admin.id, updatedAt }, before?.updatedAt ?? null);
      if (!isSaved) throw changedMeanwhile();
      await repositories.audit.add(scopeOf(admin), {
        ...{ id: randomUUID(), actorId: admin.id, action, targetId: contentTarget(source), detail, createdAt: clock() },
      });
    });
    return read(admin, source);
  }

  return {
    async list(admin) {
      const edits = await contentEdits.list(editsThatCount(scopeOf(admin)));
      return { entries: sources.map((source) => toEntry(stateOf(source, edits, ownWorkspace(admin)))) };
    },

    read: async (admin, type, slug) => read(admin, findSource(type, slug)),

    save: async (admin, type, slug, input) =>
      change(admin, findSource(type, slug), input.seen, ({ fields, isHidden }) => {
        const texts = checkTexts(fields, input.texts);
        const edited = fields.filter(({ key, original }) => texts[key] !== original);
        const changed = fields.filter(({ key, text }) => texts[key] !== text);
        return {
          action: "content.edited",
          detail: shorten(changed.map(({ group, label }) => `${group}: ${label}`)),
          texts: Object.fromEntries(edited.map(({ key, inFile }) => [key, { was: inFile, now: texts[key]! }])),
          isHidden,
        };
      }),

    async setHidden(admin, type, slug, input) {
      const source = findSource(type, slug);
      if (!canHide(source.type)) throw new AppError("invalid_input", "Only problems and tutorials can be hidden.");
      const mustStay = input.isHidden ? await whyItMustStay(source) : null;
      if (mustStay) throw new AppError("invalid_input", mustStay);
      return change(admin, source, input.seen, ({ before }) => ({
        action: input.isHidden ? "content.hidden" : "content.shown",
        detail: null,
        texts: before?.texts ?? {},
        isHidden: input.isHidden,
      }));
    },

    reset: async (admin, type, slug, input) =>
      change(admin, findSource(type, slug), input.seen, ({ isHiddenBefore }) => ({
        ...{ action: "content.reset", detail: null, texts: {}, isHidden: isHiddenBefore },
      })),
  };
}

/** The target of an entry in the audit log. */
export const contentTarget = ({ type, slug }: { type: ContentType; slug: string }) => `${type}/${slug}`;

type Change = Pick<ContentEdit, "texts" | "isHidden"> & { action: AuditAction; detail: string | null };

interface State {
  source: Source;
  /** The edit of this admin's own layer. */
  before: ContentEdit | null;
  fields: (ContentField & { inFile: string })[];
  isHidden: boolean;
  /** Without the edit. Only a demo admin can meet something that a real admin has hidden. */
  isHiddenBefore: boolean;
}

function stateOf(source: Source, edits: ContentEdit[], workspaceId: WorkspaceId): State {
  const layers = sortLayers(edits, [...new Set([everyonesContent, workspaceId])], source.type, source.slug);
  const below = layers.filter((edit) => edit.workspaceId !== workspaceId);
  const before = layers.find((edit) => edit.workspaceId === workspaceId) ?? null;
  const fields: State["fields"] = [];
  source.read((about: FieldAbout, inFile) => {
    const own = before?.texts[about.key];
    fields.push({
      ...about,
      text: editedText(layers, about.key, inFile),
      original: editedText(below, about.key, inFile),
      outdated: own && own.was !== inFile ? own.now : null,
      inFile,
    });
    return inFile;
  });
  return { source, before, fields, isHidden: isHidden(layers), isHiddenBefore: isHidden(below) };
}

const toEntry = ({ source: { type, slug, course }, before, fields, isHidden }: State): ContentEntry => ({
  ...{ type, slug, course, isHidden },
  title: fields.find(({ key }) => key === "title")!.text,
  isEdited: fields.some(({ text, original }) => text !== original),
  isOutdated: fields.some(({ outdated }) => outdated !== null),
  updatedAt: before?.updatedAt.toISOString() ?? null,
});

/** The old text is kept next to the new one, so both count. */
const sizeOf = (edits: ContentEdit["texts"][]) =>
  edits.flatMap((texts) => Object.values(texts)).reduce((size, { was, now }) => size + was.length + now.length, 0);

const ownWorkspace = (admin: User): WorkspaceId => (isDemoUser(admin) ? admin.workspaceId : everyonesContent);

/** Progress and points belong to the lessons of a course, so a course always stays complete. */
const canHide = (type: ContentType) => type === "problem" || type === "tutorial";

const changedMeanwhile = () =>
  new AppError("invalid_input", "Somebody has changed this since you opened it. Copy your text, and load the page again.");

/** All of them, checked, with the same line breaks everywhere. */
function checkTexts(fields: State["fields"], texts: Record<string, string>): Record<string, string> {
  if (fields.length !== Object.keys(texts).length || fields.some(({ key }) => texts[key] === undefined)) throw changedMeanwhile();
  const wrong: Record<string, string> = {};
  const checked = Object.fromEntries(
    fields.map(({ key, kind }) => {
      const schema = kind === "line" ? lineSchema(1, contentLimits.line) : textSchema(1, contentLimits.text);
      const { data, error } = schema.safeParse(texts[key]);
      if (error) wrong[key] = error.issues[0]!.message;
      return [key, data ?? ""];
    }),
  );
  if (Object.keys(wrong).length > 0) throw new AppError("invalid_input", "Please check the marked fields.", { fields: wrong });
  if (Object.values(checked).join("").length > maxTextOfOne) {
    throw new AppError("invalid_input", `This is too long. All texts together can have ${maxTextOfOne.toLocaleString("en")} characters.`);
  }
  return checked;
}

const maxDetail = 200;

function shorten(parts: string[]): string | null {
  const text = parts.join(", ");
  if (text.length <= maxDetail) return text || null;
  return `${text.slice(0, maxDetail - 3).toWellFormed()}...`;
}
