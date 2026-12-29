import { z } from "zod";
import { badgeSchema, standingSchema } from "./ranking.ts";
import { storableTextSchema } from "./text.ts";

export const roles = ["learner", "employer", "admin"] as const;
export const roleSchema = z.enum(roles);
export type Role = z.infer<typeof roleSchema>;

/** Nobody can make themselves an admin. */
export const signUpRoleSchema = z.enum(["learner", "employer"], "Choose learner or employer");
export type SignUpRole = z.infer<typeof signUpRoleSchema>;

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters")
  .max(60, "Use at most 60 characters")
  .regex(/^[^\p{C}\p{Zl}\p{Zp}]*$/u, "This contains characters that cannot be shown");

const link = z
  .url({ protocol: /^https$/, error: "Use a full address that starts with https://" })
  .max(200, "This is too long")
  .nullable();

export const profileLinksSchema = z.object({ website: link, github: link, linkedin: link });
export type ProfileLinks = z.infer<typeof profileLinksSchema>;

export const noLinks: ProfileLinks = { website: null, github: null, linkedin: null };

/** Sample people have names like "maya-sample", so everyone sees at once that they are made up. */
export const sampleEnding = "-sample";
const reservedUsernames = ["admin", "administrator", "compilex", "support", "help", "team", "system", "root", "me", "demo"];

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters")
  .max(30, "Use at most 30 characters")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use letters, numbers and single hyphens")
  .refine((name) => !name.endsWith(sampleEnding), "Only sample people have names that end like this")
  .refine((name) => !reservedUsernames.includes(name), "This name is reserved");

export const profileSchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  bio: storableTextSchema.trim().max(300, "Use at most 300 characters"),
  links: profileLinksSchema,
  isPublic: z.boolean(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/** The first page for someone who already had a login from another app. */
export const welcomeSchema = z.object({ displayName: displayNameSchema, role: signUpRoleSchema });

const learnerProfileSchema = z.object({
  standing: standingSchema,
  /** How many problems, and how many there are. */
  solved: z.number(),
  problems: z.number(),
  /** The newest first. */
  lastSolved: z.array(z.object({ slug: z.string(), title: z.string(), solvedAt: z.iso.datetime() })),
  /** Those that the person has started or passed lessons of. */
  courses: z.array(z.object({ slug: z.string(), title: z.string(), lessons: z.number(), passed: z.number() })),
  /** The oldest first. The date is the one in Dhaka, like every day here, so it is the same wherever somebody lives. */
  badges: z.array(z.object({ badge: badgeSchema, earnedOn: z.iso.date() })),
  /** Only people whom the reader can see. */
  followers: z.number(),
  following: z.number(),
  /** By the reader. */
  isFollowed: z.boolean(),
});
export type LearnerProfile = z.infer<typeof learnerProfileSchema>;

/** What everyone may see of a person. An email address is never part of it. */
export const publicProfileSchema = z.object({
  username: z.string(),
  displayName: z.string(),
  role: roleSchema,
  bio: z.string(),
  links: profileLinksSchema,
  isSample: z.boolean(),
  isYou: z.boolean(),
  joinedAt: z.iso.datetime(),
  /** Null for employers and admins. */
  learner: learnerProfileSchema.nullable(),
});
export type PublicProfile = z.infer<typeof publicProfileSchema>;

export const userStatusSchema = z.enum(["active", "suspended"]);
export type UserStatus = z.infer<typeof userStatusSchema>;

export const userListQuerySchema = z.object({
  search: storableTextSchema.trim().max(100).default(""),
  role: roleSchema.optional(),
  status: userStatusSchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type UserListQuery = z.infer<typeof userListQuerySchema>;

export const userListSchema = z.object({
  users: z.array(
    z.object({
      id: z.string(),
      username: z.string(),
      displayName: z.string(),
      email: z.string(),
      role: roleSchema,
      status: userStatusSchema,
      isSample: z.boolean(),
      isYou: z.boolean(),
      /** Null when the reader can change this person. */
      fixedBecause: z.enum(["you", "sample", "demo_account"]).nullable(),
      joinedAt: z.iso.datetime(),
    }),
  ),
  total: z.number(),
  pageSize: z.number(),
});
export type UserList = z.infer<typeof userListSchema>;

/** One change at a time, so the question before it can say exactly what happens. */
export const userChangeSchema = z.union([z.strictObject({ role: roleSchema }), z.strictObject({ status: userStatusSchema })]);
export type UserChange = z.infer<typeof userChangeSchema>;
