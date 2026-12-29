import { z } from "zod";
import { storableTextSchema } from "./text.ts";

export const contentTypes = ["problem", "course", "lesson", "tutorial"] as const;
export const contentTypeSchema = z.enum(contentTypes);
export type ContentType = z.infer<typeof contentTypeSchema>;

const contentEntrySchema = z.object({
  type: contentTypeSchema,
  /** For a lesson with its course: "introduction-to-python.lists". */
  slug: z.string(),
  title: z.string(),
  /** Only for lessons. */
  course: z.string().nullable(),
  isEdited: z.boolean(),
  isHidden: z.boolean(),
  /** A text of the site has changed after the edit, so the edit does not count any more. */
  isOutdated: z.boolean(),
  updatedAt: z.iso.datetime().nullable(),
});
export type ContentEntry = z.infer<typeof contentEntrySchema>;

/** In the order of the site. A lesson comes after its course. */
export const contentListSchema = z.object({ entries: z.array(contentEntrySchema) });
export type ContentList = z.infer<typeof contentListSchema>;

export const contentLimits = { line: 250, text: 5_000 } as const;

const contentFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  /** Fields with the same group stand together. */
  group: z.string(),
  /** `line` has no breaks. In `paragraphs`, an empty line begins the next one. */
  kind: z.enum(["line", "text", "paragraphs"]),
  text: z.string(),
  /** What is shown without the edit. */
  original: z.string(),
  /** An edit that does not count any more, because the original has changed since then. */
  outdated: z.string().nullable(),
});
export type ContentField = z.infer<typeof contentFieldSchema>;

export const contentItemSchema = contentEntrySchema.extend({
  fields: z.array(contentFieldSchema),
  canHide: z.boolean(),
  /** Why it cannot be hidden at the moment. */
  mustStay: z.string().nullable(),
});
export type ContentItem = z.infer<typeof contentItemSchema>;

/** The time of the edit that the admin has read, or null. So nobody overwrites the work of somebody else unseen. */
const seenSchema = z.iso.datetime().nullable();

/** All texts, also those that stay as they are. */
export const contentTextsSchema = z.object({
  texts: z.record(z.string().max(40), storableTextSchema.max(contentLimits.text)),
  seen: seenSchema,
});
export type ContentTexts = z.infer<typeof contentTextsSchema>;

export const contentVisibilitySchema = z.object({ isHidden: z.boolean(), seen: seenSchema });
export type ContentVisibility = z.infer<typeof contentVisibilitySchema>;

export const contentResetSchema = z.object({ seen: z.iso.datetime() });
export type ContentReset = z.infer<typeof contentResetSchema>;
