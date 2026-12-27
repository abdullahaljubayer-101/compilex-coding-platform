import { z } from "zod";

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
