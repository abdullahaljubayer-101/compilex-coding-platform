import { maxCvBytes } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { Download, route, sessionOf } from "../route.ts";

const pdf = "application/pdf";

export const cvRoutes = ({ cvs }: Pick<Services, "cvs">) => [
  route({
    method: "get",
    path: "/me/cvs",
    allow: "jobs.apply",
    handle: ({ caller }) => cvs.list(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/me/cvs",
    allow: "jobs.apply",
    upload: { type: pdf, maxBytes: maxCvBytes },
    handle: ({ file, caller }) => cvs.add(sessionOf(caller).user, caller.ip, file),
  }),
  route({
    method: "delete",
    path: "/me/cvs/:id",
    allow: "jobs.apply",
    handle: ({ params, caller }) => cvs.remove(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "post",
    path: "/me/cvs/:id/link",
    allow: "jobs.apply",
    handle: ({ params, caller }) => cvs.linkToOwn(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "post",
    path: "/applications/:id/cv-link",
    allow: "cv.link",
    handle: ({ params, caller }) => cvs.linkToSent(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "post",
    path: "/admin/applications/:id/cv-link",
    allow: "admin.cv.open",
    handle: ({ params, caller }) => cvs.linkForAdmin(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "get",
    path: "/cv/:token",
    allow: "cv.read",
    async handle({ params, caller }) {
      const { name, content } = await cvs.open(sessionOf(caller).user, params["token"] ?? "");
      return new Download(name, pdf, content);
    },
  }),
];
