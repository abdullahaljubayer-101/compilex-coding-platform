import type { Role } from "@compilex/shared";
import { Building2, GraduationCap, ShieldCheck, type LucideIcon } from "lucide-react";

/** The first page of each role. */
export const homeOf: Record<Role, string> = { learner: "/practice", employer: "/employer", admin: "/admin" };
/** What a link to it says. */
export const homeLabelOf: Record<Role, string> = { learner: "Go on with practice", employer: "Your jobs", admin: "Numbers" };

export const roleInfo: Record<Role, { label: string; Icon: LucideIcon; about: string }> = {
  learner: { label: "Learner", Icon: GraduationCap, about: "Solve problems, take lessons and find a job." },
  employer: { label: "Employer", Icon: Building2, about: "Present a company and post jobs." },
  admin: { label: "Admin", Icon: ShieldCheck, about: "Look after people, companies and content." },
};
