import { createdSchema, cvLinkSchema, cvListSchema, maxCvBytes } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { Download, route, sessionOf } from "../route.ts";

const pdf = "application/pdf";

export const cvRoutes = ({ cvs }: Pick<Services, "cvs">) => [
  route({
    method: "get",
    path: "/me/cvs",
    about: "The own CV files and the ready sample CV",
    answer: cvListSchema,
    allow: "jobs.apply",
    handle: ({ caller }) => cvs.list(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/me/cvs",
    about: "Adds a CV. The body is the PDF itself, and its name is in the header X-File-Name",
    answer: createdSchema,
    allow: "jobs.apply",
    upload: { type: pdf, maxBytes: maxCvBytes },
    handle: ({ file, caller }) => cvs.add(sessionOf(caller).user, caller.ip, file),
  }),
  route({
    method: "delete",
    path: "/me/cvs/:id",
    about: "Deletes a CV, also for the employers who have it",
    allow: "jobs.apply",
    handle: ({ params, caller }) => cvs.remove(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "post",
    path: "/me/cvs/:id/link",
    about: "A link to an own CV that works for 60 seconds",
    answer: cvLinkSchema,
    allow: "jobs.apply",
    handle: ({ params, caller }) => cvs.linkToOwn(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "post",
    path: "/applications/:id/cv-link",
    about: "The same for the CV of an application",
    answer: cvLinkSchema,
    allow: "cv.link",
    handle: ({ params, caller }) => cvs.linkToSent(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "post",
    path: "/admin/applications/:id/cv-link",
    about: "The same for an admin. It is written into the audit log",
    answer: cvLinkSchema,
    allow: "admin.cv.open",
    handle: ({ params, caller }) => cvs.linkForAdmin(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "get",
    path: "/cv/:token",
    about: "Sends the CV. Only for the person who asked for the link",
    sends: "application/pdf",
    allow: "cv.read",
    async handle({ params, caller }) {
      const { name, content } = await cvs.open(sessionOf(caller).user, params["token"] ?? "");
      return new Download(name, pdf, content);
    },
  }),
];
