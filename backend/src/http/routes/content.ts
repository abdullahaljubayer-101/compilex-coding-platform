import { contentResetSchema, contentTextsSchema, contentVisibilitySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

const place = ({ params }: { params: Record<string, string | undefined> }) => [params["type"] ?? "", params["slug"] ?? ""] as const;

export const contentRoutes = ({ contentAdmin }: Pick<Services, "contentAdmin">) => [
  route({
    method: "get",
    path: "/admin/content",
    allow: "admin.content.read",
    handle: ({ caller }) => contentAdmin.list(sessionOf(caller).user),
  }),
  route({
    method: "get",
    path: "/admin/content/:type/:slug",
    allow: "admin.content.read",
    handle: (request) => contentAdmin.read(sessionOf(request.caller).user, ...place(request)),
  }),
  route({
    method: "put",
    path: "/admin/content/:type/:slug",
    allow: "admin.content.change",
    body: contentTextsSchema,
    handle: (request) => contentAdmin.save(sessionOf(request.caller).user, ...place(request), request.body),
  }),
  route({
    method: "post",
    path: "/admin/content/:type/:slug/visibility",
    allow: "admin.content.change",
    body: contentVisibilitySchema,
    handle: (request) => contentAdmin.setHidden(sessionOf(request.caller).user, ...place(request), request.body),
  }),
  route({
    method: "post",
    path: "/admin/content/:type/:slug/reset",
    allow: "admin.content.change",
    body: contentResetSchema,
    handle: (request) => contentAdmin.reset(sessionOf(request.caller).user, ...place(request), request.body),
  }),
];
