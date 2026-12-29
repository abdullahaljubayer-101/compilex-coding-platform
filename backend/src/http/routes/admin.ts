import { auditLogSchema, auditQuerySchema, numbersSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const adminRoutes = ({ auditLog, numbers }: Pick<Services, "auditLog" | "numbers">) => [
  route({
    method: "get",
    path: "/admin/numbers",
    about: "Numbers about the platform, and what is used of the free limits",
    answer: numbersSchema,
    allow: "admin.numbers.read",
    handle: ({ caller }) => numbers.read(sessionOf(caller).user),
  }),
  route({
    method: "get",
    path: "/admin/audit",
    about: "What admins have done, 20 on a page",
    answer: auditLogSchema,
    allow: "admin.audit.read",
    query: auditQuerySchema,
    handle: ({ query, caller }) => auditLog.read(sessionOf(caller).user, query),
  }),
];
