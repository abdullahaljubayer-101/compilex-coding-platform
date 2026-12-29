import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import type { ApiReference } from "../../src/http/reference/openapi.ts";
import { startSite } from "../helpers/start-site.ts";

/** Reads the first cell of every table with routes, like "`PUT`, `DELETE /me/cvs/:id`". */
async function routesInApiDoc(): Promise<string[]> {
  const text = await readFile(new URL("../../../docs/API.md", import.meta.url), "utf8");
  return text.split("\n").flatMap((line) => {
    const cell = line.match(/^\| (`(?:GET|POST|PUT|PATCH|DELETE)\b[^|]*)\|/)?.[1] ?? "";
    let methods: string[] = [];
    return [...cell.matchAll(/`([^`]+)`/g)].flatMap(([, part = "", ], index, all) => {
      const [first = "", second] = part.split(" ");
      const isMethod = !first.startsWith("/");
      const isAfterMethodAlone = index > 0 && !all[index - 1]![1]!.includes("/");
      if (isMethod) methods = isAfterMethodAlone ? [...methods, first] : [first];
      const path = isMethod ? second : first;
      return path ? methods.map((method) => `${method} ${path.split("?")[0]}`) : [];
    });
  });
}

const sorted = (list: string[]) => [...new Set(list)].toSorted();

describe("the reference of the API", () => {
  it("names exactly the routes that exist, in docs/API.md and in the OpenAPI file", async () => {
    const site = await startSite();
    const real = sorted(site.routes.map(({ method, path }) => `${method.toUpperCase()} ${path}`));
    const { status, body } = await site.openBrowser().get("/openapi.json");
    const { paths } = body as ApiReference;
    const inFile = Object.entries(paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method.toUpperCase()} ${path.replaceAll(/\{(\w+)\}/g, ":$1")}`),
    );
    expect(status).toBe(200);
    expect(sorted(inFile)).toEqual(real);
    expect(sorted(await routesInApiDoc())).toEqual(real);
  });

  it("says for each route who may use it, what goes in and what comes back", async () => {
    const site = await startSite();
    const { paths } = (await site.openBrowser().get("/openapi.json")).body as ApiReference;
    expect(paths["/admin/numbers"]!["get"]).toMatchObject({ tags: ["Admin"], description: "For admins and demo admins." });
    expect(paths["/cron/nightly"]!["get"]!.description).toContain("scheduler");
    expect(paths["/people/{username}"]!["get"]!.parameters).toEqual([{ name: "username", in: "path", required: true, schema: { type: "string" } }]);
    for (const { path, body, answer, about } of site.routes) {
      expect(about).toMatch(/^[A-Z0-9].*[^.]$/);
      for (const schema of [body, answer]) if (schema) expect(schema, path).toHaveProperty("parse");
    }
    // A link to another part of the file would need that part to be there.
    expect(JSON.stringify(paths)).not.toContain("$ref");
  });

  it("is also a page that our security headers allow: no script, and no style inside", async () => {
    const site = await startSite();
    const { status, headers, body } = await site.openBrowser().get("/docs");
    expect([status, headers.get("Content-Type")]).toEqual([200, "text/html; charset=utf-8"]);
    const html = body as string;
    expect(html).not.toMatch(/<script|<style|style=|\son\w+=|https?:/i);
    for (const { path, about } of site.routes) {
      expect(html).toContain(`<code>${path.replaceAll(/:(\w+)/g, "{$1}")}</code>`);
      expect(html).toContain(about.replaceAll("'", "&#39;"));
    }
    const style = await site.openBrowser().get("/docs/style.css");
    expect([style.status, style.headers.get("Content-Type")]).toEqual([200, "text/css; charset=utf-8"]);
  });
});
