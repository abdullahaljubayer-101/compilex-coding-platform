import { z } from "zod";
import { lineSchema, storableTextSchema, textSchema } from "./text.ts";

export const jobTypes = ["full_time", "part_time", "contract", "internship"] as const;
export const jobTypeSchema = z.enum(jobTypes, "Choose a type");
export type JobType = z.infer<typeof jobTypeSchema>;
export const jobTypeNames: Record<JobType, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
};

export const jobLevels = ["entry", "mid", "senior"] as const;
export const jobLevelSchema = z.enum(jobLevels, "Choose a level");
export type JobLevel = z.infer<typeof jobLevelSchema>;
export const jobLevelNames: Record<JobLevel, string> = { entry: "Entry level", mid: "Mid level", senior: "Senior" };

export const jobPlaces = ["remote", "on_site"] as const;
export const jobPlaceSchema = z.enum(jobPlaces);
export type JobPlace = z.infer<typeof jobPlaceSchema>;
export const jobPlaceNames: Record<JobPlace, string> = { remote: "Remote", on_site: "On site" };

export const reviewStatuses = ["pending", "approved", "rejected"] as const;
/** What an admin thinks of a company. */
export const companyStatusSchema = z.enum(reviewStatuses);
export type CompanyStatus = z.infer<typeof companyStatusSchema>;

/** What an admin has turned down. Until the next yes, its employer cannot see who has applied. */
const turnedDownSchema = z.enum(["company", "job"]).nullable();
export type TurnedDown = z.infer<typeof turnedDownSchema>;

/** A published job whose last day is over counts as closed. */
export const jobStatusSchema = z.enum(["draft", "pending", "published", "rejected", "closed"]);
export type JobStatus = z.infer<typeof jobStatusSchema>;

export const applicationStatuses = ["received", "in_review", "interview", "offer", "rejected", "withdrawn"] as const;
export const applicationStatusSchema = z.enum(applicationStatuses);
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;
export const applicationStatusNames: Record<ApplicationStatus, string> = {
  received: "Received",
  in_review: "In review",
  interview: "Interview",
  offer: "Offer",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

/** Where somebody stands who has applied. */
const ownApplicationSchema = z.object({ id: z.string(), status: applicationStatusSchema });

export const jobSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  location: z.string(),
  isRemote: z.boolean(),
  type: jobTypeSchema,
  level: jobLevelSchema,
  salary: z.string().nullable(),
  skills: z.array(z.string()),
  publishedAt: z.iso.datetime(),
  /** The last day to apply, in Dhaka. */
  closesOn: z.iso.date().nullable(),
  isSample: z.boolean(),
  /** It lies in the private copy of the reader, so nobody else can find it. */
  isPrivate: z.boolean(),
  /** Of the reader. */
  application: ownApplicationSchema.nullable(),
});
export type JobSummary = z.infer<typeof jobSummarySchema>;

const searchText = storableTextSchema.trim().max(100);
export const jobFilterSchema = z.object({
  search: searchText.default(""),
  type: jobTypeSchema.optional(),
  level: jobLevelSchema.optional(),
  place: jobPlaceSchema.optional(),
});
export type JobFilter = z.infer<typeof jobFilterSchema>;

export const jobQuerySchema = jobFilterSchema.extend({ page: z.coerce.number().int().min(1).max(10_000).default(1) });
export type JobQuery = z.infer<typeof jobQuerySchema>;

export const jobListSchema = z.object({ jobs: z.array(jobSummarySchema), total: z.number(), pageSize: z.number() });
export type JobList = z.infer<typeof jobListSchema>;

const companySchema = z.object({ name: z.string(), website: z.string().nullable(), about: z.string(), isSample: z.boolean() });

export const jobDetailsSchema = jobSummarySchema.extend({
  description: z.string(),
  aboutCompany: companySchema,
  /** An application to it is answered by itself, because nobody real reads it. */
  isAutomatic: z.boolean(),
  /** The reader has posted it. */
  isYours: z.boolean(),
});
export type JobDetails = z.infer<typeof jobDetailsSchema>;

// The employer

export const companyInputSchema = z.object({
  name: lineSchema(2, 80),
  website: z.url({ protocol: /^https$/, error: "Use a full address that starts with https://" }).max(200, "This is too long").nullable(),
  about: textSchema(20, 1_000),
});
export type CompanyInput = z.infer<typeof companyInputSchema>;

export const maxSkills = 8;
/** The longest time that a job can stay open. */
export const maxOpenDays = 180;

export const jobInputSchema = z.object({
  title: lineSchema(3, 100),
  location: lineSchema(2, 80),
  isRemote: z.boolean(),
  type: jobTypeSchema,
  level: jobLevelSchema,
  salary: lineSchema(2, 60).nullable(),
  skills: z
    .array(lineSchema(1, 30))
    .min(1, "Name at least one skill")
    .max(maxSkills, `Name at most ${maxSkills} skills`)
    .refine((skills) => new Set(skills.map((skill) => skill.toLowerCase())).size === skills.length, "One skill is there twice"),
  description: textSchema(50, 5_000),
  closesOn: z.iso.date("Choose a date").nullable(),
  /** A draft is only for the employer. Without it, the job goes to the admin. */
  isDraft: z.boolean(),
});
export type JobInput = z.infer<typeof jobInputSchema>;

export const postJobSchema = jobInputSchema.extend({ companyId: z.uuid() });

const employerJobSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: jobStatusSchema,
  /** Why the admin said no. */
  note: z.string().nullable(),
  isSample: z.boolean(),
  updatedAt: z.iso.datetime(),
  closesOn: z.iso.date().nullable(),
  applications: z.number(),
  /** Nobody has looked at them yet. */
  newApplications: z.number(),
  /** With a value, both numbers are 0. */
  hiddenBecause: turnedDownSchema,
});
export type EmployerJob = z.infer<typeof employerJobSchema>;

const employerCompanySchema = companySchema.extend({
  id: z.string(),
  status: companyStatusSchema,
  note: z.string().nullable(),
  /** The made-up company to practice with. Only its owner can see it, and nothing in it waits for an admin. */
  isPractice: z.boolean(),
  jobs: z.array(employerJobSchema),
});
export type EmployerCompany = z.infer<typeof employerCompanySchema>;

/** The own company first. */
export const employerSchema = z.object({ companies: z.array(employerCompanySchema) });
export type Employer = z.infer<typeof employerSchema>;

export const createdSchema = z.object({ id: z.string() });

export const receivedApplicationSchema = z.object({
  id: z.string(),
  applicant: z.object({
    name: z.string(),
    /** Null for somebody who hides the profile. */
    username: z.string().nullable(),
    isSample: z.boolean(),
  }),
  status: applicationStatusSchema,
  /** Both are gone after the applicant has taken the application back. */
  note: z.string(),
  cv: z.enum(["sample", "own", "gone"]),
  appliedAt: z.iso.datetime(),
  changedAt: z.iso.datetime(),
});
export type ReceivedApplication = z.infer<typeof receivedApplicationSchema>;

/** Which page of the applications. */
export const applicationPageSchema = z.object({ page: z.coerce.number().int().min(1).max(10_000).default(1) });

/** One job with everything that its employer, or an admin, can see. */
export const managedJobSchema = z.object({
  id: z.string(),
  title: z.string(),
  location: z.string(),
  isRemote: z.boolean(),
  type: jobTypeSchema,
  level: jobLevelSchema,
  salary: z.string().nullable(),
  skills: z.array(z.string()),
  description: z.string(),
  closesOn: z.iso.date().nullable(),
  status: jobStatusSchema,
  reviewNote: z.string().nullable(),
  isSample: z.boolean(),
  isPractice: z.boolean(),
  company: companySchema.extend({ id: z.string(), status: companyStatusSchema }),
  updatedAt: z.iso.datetime(),
  /** With a value, the employer gets no applications. An admin still does. */
  hiddenBecause: turnedDownSchema,
  /** One page of them, the newest first. */
  applications: z.array(receivedApplicationSchema),
  applicationCount: z.number().int(),
  pageSize: z.number().int(),
});
export type ManagedJob = z.infer<typeof managedJobSchema>;

/** What an employer can answer. */
export const answerStatuses = ["in_review", "interview", "offer", "rejected"] as const;
export const applicationAnswerSchema = z.object({ status: z.enum(answerStatuses) });
export type AnswerStatus = (typeof answerStatuses)[number];

// The applicant

/** The ready CV that everyone can use. */
export const sampleCvId = "sample";
export const maxCvBytes = 2 * 1024 * 1024;

export const cvListSchema = z.object({
  cvs: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      isSample: z.boolean(),
      size: z.number(),
      uploadedAt: z.iso.datetime().nullable(),
      /** Applications that still need it. */
      uses: z.number(),
    }),
  ),
  /** How many own files somebody can keep. */
  max: z.number(),
});
export type CvList = z.infer<typeof cvListSchema>;
export type Cv = CvList["cvs"][number];

export const applySchema = z.object({
  cvId: z.union([z.literal(sampleCvId), z.uuid()], "Choose a CV"),
  note: textSchema(0, 1_000),
});
export type ApplyInput = z.infer<typeof applySchema>;

const applicationSchema = z.object({
  id: z.string(),
  /** Null when the job is not there any more or is closed for others. */
  jobId: z.string().nullable(),
  jobTitle: z.string(),
  company: z.string(),
  isSample: z.boolean(),
  /** The answers come by themselves after some time. */
  isAutomatic: z.boolean(),
  status: applicationStatusSchema,
  /** The oldest first. */
  history: z.array(z.object({ status: applicationStatusSchema, at: z.iso.datetime() })),
  /** When the next automatic answer comes. */
  nextAt: z.iso.datetime().nullable(),
  canWithdraw: z.boolean(),
  note: z.string(),
  cv: z.enum(["sample", "own", "gone"]),
  /** Null when it is gone. */
  cvName: z.string().nullable(),
  appliedAt: z.iso.datetime(),
});
export type Application = z.infer<typeof applicationSchema>;

export const applicationListSchema = z.object({ applications: z.array(applicationSchema) });
export type ApplicationList = z.infer<typeof applicationListSchema>;

/** The address of a file for one person. It works for a minute. */
export const cvLinkSchema = z.object({ path: z.string() });

// The admin

export const reviewQuerySchema = z.object({
  status: companyStatusSchema.default("pending"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type ReviewQuery = z.infer<typeof reviewQuerySchema>;

const reviewSchema = z.object({
  id: z.string(),
  isSample: z.boolean(),
  /** Sample rows are the same for everyone, so nobody decides about them. */
  canDecide: z.boolean(),
  note: z.string().nullable(),
  /** The admin sends it back with the decision, so nobody can approve a text that has changed meanwhile. */
  updatedAt: z.iso.datetime(),
});

export const companyReviewsSchema = z.object({
  companies: z.array(
    reviewSchema.extend({ ...companySchema.shape, status: companyStatusSchema, owner: z.string(), jobs: z.number() }),
  ),
  total: z.number(),
  pageSize: z.number(),
});
export type CompanyReviews = z.infer<typeof companyReviewsSchema>;

export const jobReviewsSchema = z.object({
  jobs: z.array(
    reviewSchema.extend({
      title: z.string(),
      company: z.string(),
      companyStatus: companyStatusSchema,
      location: z.string(),
      type: jobTypeSchema,
      status: jobStatusSchema,
    }),
  ),
  total: z.number(),
  pageSize: z.number(),
});
export type JobReviews = z.infer<typeof jobReviewsSchema>;

export const jobReviewSchema = managedJobSchema.extend({ canDecide: z.boolean(), owner: z.string() });
export type JobReview = z.infer<typeof jobReviewSchema>;

export const decisionSchema = z
  .object({
    isApproved: z.boolean(),
    note: textSchema(0, 500),
    seen: z.iso.datetime(),
  })
  .refine(({ isApproved, note }) => isApproved || note.length >= 5, { path: ["note"], message: "Say in a few words what has to change" });
export type Decision = z.infer<typeof decisionSchema>;
