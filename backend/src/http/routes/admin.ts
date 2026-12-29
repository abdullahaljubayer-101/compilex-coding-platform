import { auditQuerySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const adminRoutes = ({ auditLog }: Pick<Services, "auditLog">) => [
  route({
    method: "get",
    path: "/admin/audit",
    allow: "admin.audit.read",
    query: auditQuerySchema,
    handle: ({ query, caller }) => auditLog.read(sessionOf(caller).user, query),
  }),
];
