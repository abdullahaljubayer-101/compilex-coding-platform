import { errorBodySchema, jobEventSchema } from "@compilex/shared";
import { z } from "zod";
import { callerKinds, permissions, type CallerKind } from "../../policies/permissions.ts";
import { eventLines } from "../middleware/errors.ts";
import { cronJob, type Route } from "../route.ts";

export interface Operation {
  tags: [string];
  summary: string;
  description: string;
  parameters?: object[];
  requestBody?: object;
  responses: Record<string, object>;
}

export interface ApiReference {
  openapi: string;
  info: { title: string; version: string; description: string };
  servers: { url: string }[];
  paths: Record<string, Record<string, Operation>>;
}

/** The first one that fits gives the chapter. */
const chapters: [RegExp, string][] = [
  [/^\/admin\//, "Admin"],
  [/^\/(jobs|applications|cv|me\/(jobs|companies|cvs|applications))/, "Jobs"],
  [/^\/(auth|me)/, "Sign-in and account"],
  [/^\/(problems|submissions|compiler|bookmarks\/problem)/, "Practice and judge"],
  [/^\/(learning|courses|tutorials|enrollments|bookmarks)/, "Learning"],
  [/^\/(leaderboard|people)/, "Ranking and people"],
  [/^\/assistant/, "Assistant"],
  [/^\/demo/, "Demo"],
];

const names: Record<CallerKind, string> = {
  signed_out: "signed-out visitors",
  half_signed_in: "people who still need the second step",
  learner: "learners",
  employer: "employers",
  admin: "admins",
  demo_learner: "demo learners",
  demo_employer: "demo employers",
  demo_admin: "demo admins",
};

/** Everything in it comes from the routes that really run, so it cannot be out of date. */
export function describeApi(routes: readonly Route[]): ApiReference {
  const paths: ApiReference["paths"] = {};
  for (const route of routes) {
    const path = route.path.replaceAll(/:(\w+)/g, "{$1}");
    paths[path] = { ...paths[path], [route.method]: describeRoute(route) };
  }
  return {
    openapi: "3.1.1",
    info: {
      title: "CompileX API",
      version: "1",
      description:
        "The API behind the pages of CompileX. It is made for this site only: a request that changes something needs the header X-CompileX: 1 and must come from our own pages. The session is a cookie that no script can read.",
    },
    servers: [{ url: "/api" }],
    paths,
  };
}

function describeRoute(route: Route): Operation {
  const content = contentOf(route);
  const named = [...route.path.matchAll(/:(\w+)/g)].map(([, name]) => ({ name, in: "path", required: true, schema: { type: "string" } }));
  const parameters = [...named, ...(route.query ? describeQuery(route.query) : [])];
  return {
    tags: [chapters.find(([start]) => start.test(route.path))?.[1] ?? "System"],
    summary: route.about,
    description: describeCallers(route.allow),
    ...(parameters.length > 0 && { parameters }),
    ...(route.body && { requestBody: { required: true, content: { "application/json": { schema: toJson(route.body, "input") } } } }),
    ...(route.upload && { requestBody: { required: true, content: { [route.upload.type]: {} } } }),
    responses: {
      ...(content ? { "200": { description: "It worked", content } } : { "204": { description: "It worked, and there is nothing to say" } }),
      default: { description: "A clear reason why not", content: { "application/json": { schema: errorSchema } } },
    },
  };
}

function contentOf({ answer, events, sends }: Route): object | null {
  if (answer) return { "application/json": { schema: toJson(answer, "output") } };
  if (events) return { [eventLines]: { schema: toJson(jobEventSchema(events), "output") } };
  return sends ? { [sends]: {} } : null;
}

function describeCallers(allow: Route["allow"]): string {
  if (allow === cronJob) return "Only for the scheduler, with its secret.";
  const kinds: readonly CallerKind[] = permissions[allow];
  if (kinds.length === callerKinds.length) return "For everyone.";
  return `For ${new Intl.ListFormat("en").format(kinds.map((kind) => names[kind]))}.`;
}

function describeQuery(query: z.ZodType): object[] {
  const { properties = {}, required = [] } = toJson(query, "input") as { properties?: Record<string, object>; required?: string[] };
  return Object.entries(properties).map(([name, schema]) => ({ name, in: "query", required: required.includes(name), schema }));
}

/** Rules that JSON Schema cannot say are left out. The API checks them all the same. */
function toJson(schema: z.ZodType, io: "input" | "output"): object {
  const { $schema: _, ...json } = z.toJSONSchema(schema, { io, unrepresentable: "any" });
  return json;
}

const errorSchema = toJson(errorBodySchema, "output");
