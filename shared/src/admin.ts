import { z } from "zod";

/** Everything that an admin does with something of others. */
export const auditActions = [
  "company.approved",
  "company.rejected",
  "job.approved",
  "job.rejected",
  "cv.opened",
  "user.role",
  "user.suspended",
  "user.activated",
  "content.edited",
  "content.reset",
  "content.hidden",
  "content.shown",
] as const;
export const auditActionSchema = z.enum(auditActions);
export type AuditAction = z.infer<typeof auditActionSchema>;

/** What the audit log can show alone. */
export const auditTopics = ["all", "people", "jobs", "cvs", "content"] as const;
export type AuditTopic = (typeof auditTopics)[number];

/** Real things and made-up ones never stand in one list. A demo admin has only made-up ones. */
export const worldSchema = z.enum(["real", "sample"]);
export type World = z.infer<typeof worldSchema>;

export const auditQuerySchema = z.object({
  world: worldSchema.default("real"),
  topic: z.enum(auditTopics).default("all"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;

export const auditLogSchema = z.object({
  entries: z.array(
    z.object({
      id: z.string(),
      action: auditActionSchema,
      /** Null after the account of the admin was deleted. */
      actor: z.object({ name: z.string(), isSample: z.boolean(), isYou: z.boolean() }).nullable(),
      /** The name of the person, company, job or page. Null when it is gone. */
      target: z.string().nullable(),
      /** The id of a job, or type and name of a page, for the link to it. */
      targetId: z.string(),
      detail: z.string().nullable(),
      at: z.iso.datetime(),
    }),
  ),
  total: z.number().int(),
  pageSize: z.number().int(),
});
export type AuditLog = z.infer<typeof auditLogSchema>;
