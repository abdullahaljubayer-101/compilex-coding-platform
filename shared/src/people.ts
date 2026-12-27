import { z } from "zod";

export const roles = ["learner", "employer", "admin"] as const;
export type Role = (typeof roles)[number];

/** Nobody can make themselves an admin. */
export const signUpRoles = ["learner", "employer"] as const;
export type SignUpRole = (typeof signUpRoles)[number];

const link = z.url({ protocol: /^https$/, error: "Use a full address that starts with https://" }).max(200, "This is too long").nullable();

export const profileLinksSchema = z.object({ website: link, github: link, linkedin: link });
export type ProfileLinks = z.infer<typeof profileLinksSchema>;

export const noLinks: ProfileLinks = { website: null, github: null, linkedin: null };
