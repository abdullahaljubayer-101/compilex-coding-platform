import { auditQuerySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const adminRoutes = ({ auditLog, numbers }: Pick<Services, "auditLog" | "numbers">) => [
  route({
    method: "get",
    path: "/admin/numbers",
    allow: "admin.numbers.read",
    handle: ({ caller }) => numbers.read(sessionOf(caller).user),
  }),
  route({
    method: "get",
    path: "/admin/audit",
    allow: "admin.audit.read",
    query: auditQuerySchema,
    handle: ({ query, caller }) => auditLog.read(sessionOf(caller).user, query),
  }),
];
