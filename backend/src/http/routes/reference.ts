import { z } from "zod";
import { describeApi, type ApiReference } from "../reference/openapi.ts";
import { referenceStyle, renderReference } from "../reference/page.ts";
import { Page, route, type Route } from "../route.ts";

/** The list is read with the first request, when every route is in it. */
export function referenceRoutes(routes: readonly Route[]): Route[] {
  let known: ApiReference | undefined;
  const reference = () => (known ??= describeApi(routes));
  return [
    route({
      method: "get",
      path: "/openapi.json",
      about: "This reference as an OpenAPI file, for tools",
      answer: z.looseObject({ openapi: z.string() }),
      allow: "reference.read",
      handle: () => Promise.resolve(reference()),
    }),
    route({
      method: "get",
      path: "/docs",
      about: "This reference as a page",
      sends: "text/html",
      allow: "reference.read",
      handle: () => Promise.resolve(new Page("text/html", renderReference(reference()))),
    }),
    route({
      method: "get",
      path: "/docs/style.css",
      about: "The style of that page",
      sends: "text/css",
      allow: "reference.read",
      handle: () => Promise.resolve(new Page("text/css", referenceStyle)),
    }),
  ];
}
