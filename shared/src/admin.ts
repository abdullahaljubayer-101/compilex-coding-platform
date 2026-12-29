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

/** People, answers and jobs of one world. */
const worldNumbersSchema = z.object({
  people: z.object({
    learners: z.number().int(),
    employers: z.number().int(),
    admins: z.number().int(),
    /** They are counted in their role too. */
    suspended: z.number().int(),
    /** In the last seven days. */
    joinedLately: z.number().int(),
  }),
  answers: z.object({
    total: z.number().int(),
    accepted: z.number().int(),
    /** The last 14 days in Dhaka, the oldest first. Days without an answer are there too. */
    days: z.array(z.object({ day: z.iso.date(), total: z.number().int(), accepted: z.number().int() })),
  }),
  lessonsPassed: z.number().int(),
  jobs: z.object({
    open: z.number().int(),
    waiting: z.number().int(),
    companiesWaiting: z.number().int(),
    applications: z.number().int(),
  }),
});
export type WorldNumbers = z.infer<typeof worldNumbersSchema>;

const usedSchema = z.object({ used: z.number(), max: z.number() });
export type Used = z.infer<typeof usedSchema>;

/** What the site uses of its free limits. Real accounts and the demo have parts of their own. */
const freeLimitsSchema = z.object({
  parts: z.array(
    z.object({
      part: z.enum(["live", "demo"]),
      runsToday: usedSchema,
      /** In the last 30 days. */
      runs: usedSchema,
      computingSeconds: usedSchema,
      questionsToday: usedSchema,
    }),
  ),
  openVisits: usedSchema,
  /** AI companies that have a key and a daily limit of our own, because their free credit is for a whole month. */
  aiCompanies: z.array(z.object({ name: z.string(), questionsToday: usedSchema })),
  /** The free AI models that have a key, in the order in which they are asked. */
  models: z.array(
    z.object({
      name: z.string(),
      /** Null when it can be asked right now. */
      rest: z.object({ until: z.iso.datetime(), reason: z.enum(["used_up", "slow", "down", "misconfigured", "refused"]), detail: z.string() }).nullable(),
    }),
  ),
});
export type FreeLimits = z.infer<typeof freeLimitsSchema>;

export const numbersSchema = z.object({
  /** Null for a demo admin, who never learns anything about real people. */
  real: worldNumbersSchema.nullable(),
  /** For a demo admin with the own visit. */
  sample: worldNumbersSchema,
  limits: freeLimitsSchema.nullable(),
});
export type Numbers = z.infer<typeof numbersSchema>;
