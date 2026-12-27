import { errorBodySchema } from "@compilex/shared";
import { Router } from "express";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AppError } from "../../src/http/app-error.ts";
import { startApp } from "../helpers/start-app.ts";

async function readError(response: Response) {
  return errorBodySchema.parse(await response.json()).error;
}

function postJson(body: string): RequestInit {
  return { method: "POST", headers: { "Content-Type": "application/json" }, body };
}

function failingWith(error: unknown): Router {
  return Router().get("/fail", () => {
    throw error;
  });
}

describe("error format", () => {
  it("answers an unknown address with 404", async () => {
    const { call } = await startApp();
    const response = await call("/nothing-here");

    expect(response.status).toBe(404);
    expect(await readError(response)).toMatchObject({ code: "not_found" });
  });

  it("shows the message and fields of an expected error", async () => {
    const { call, log } = await startApp([
      failingWith(new AppError("invalid_input", "Please check the name.", { fields: { name: "Too short" } })),
    ]);
    const response = await call("/fail");

    expect(response.status).toBe(400);
    expect(await readError(response)).toMatchObject({
      code: "invalid_input",
      message: "Please check the name.",
      fields: { name: "Too short" },
    });
    expect(log).toEqual([]);
  });

  it("names every wrong field of an invalid input", async () => {
    const schema = z.object({ title: z.string(), pay: z.object({ min: z.number() }) });
    const { call } = await startApp([
      Router().post("/jobs", (request, response) => {
        response.json(schema.parse(request.body));
      }),
    ]);
    const response = await call("/jobs", postJson(JSON.stringify({ title: 5, pay: {} })));

    expect(response.status).toBe(400);
    expect(Object.keys((await readError(response)).fields ?? {})).toEqual(["title", "pay.min"]);
  });

  it("refuses broken JSON and a body that is too large", async () => {
    const { call } = await startApp();

    const broken = await call("/anything", postJson("{"));
    expect(broken.status).toBe(400);
    expect(await readError(broken)).toMatchObject({ code: "invalid_input" });

    const large = await call("/anything", postJson(JSON.stringify("x".repeat(200_000))));
    expect(large.status).toBe(413);
    expect(await readError(large)).toMatchObject({ code: "too_large" });
  });

  it("hides the details of an unexpected error, but logs it with the same request id", async () => {
    const { call, log } = await startApp([failingWith(new Error("the secret detail"))]);
    const response = await call("/fail");
    const text = await response.clone().text();
    const error = await readError(response);

    expect(response.status).toBe(500);
    expect(error.code).toBe("internal_error");
    expect(text).not.toMatch(/secret detail|at .*\.ts/);
    expect(response.headers.get("X-Request-Id")).toBe(error.requestId);
    expect(log).toMatchObject([{ details: { requestId: error.requestId, error: { message: "the secret detail" } } }]);
  });

  it("keeps the text of a database error out of the log, because it can repeat what a person typed", async () => {
    const databaseError = Object.assign(new Error('duplicate key "someone@example.com"'), {
      severity: "ERROR",
      code: "23505",
      detail: "Key (email)=(someone@example.com) already exists.",
    });
    const { call, log } = await startApp([failingWith(new Error("Could not save", { cause: databaseError }))]);
    await call("/fail");

    expect(JSON.stringify(log)).toContain("23505");
    expect(JSON.stringify(log)).not.toContain("someone@example.com");
  });
});

describe("headers", () => {
  it("does not let anyone keep an answer and does not name the server software", async () => {
    const { call } = await startApp();
    const { headers } = await call("/nothing-here");

    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.has("X-Powered-By")).toBe(false);
  });
});
