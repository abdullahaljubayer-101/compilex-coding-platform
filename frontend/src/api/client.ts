import { errorBodySchema, type ErrorCode } from "@compilex/shared";
import type { z } from "zod";

/** What the API says when something does not work. The text can be shown to the person. */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly code: ErrorCode | "offline";
  readonly fields: Record<string, string>;

  constructor(code: ErrorCode | "offline", message: string, fields: Record<string, string> = {}) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

export const api = {
  get: <T>(path: string, schema: z.ZodType<T>) => request("GET", path, undefined, schema),
  post: <T>(path: string, body: object, schema: z.ZodType<T>) => request("POST", path, body, schema),
  /** For calls that answer with nothing. */
  send: async (method: "POST" | "PATCH", path: string, body: object = {}): Promise<void> => {
    await call(method, path, body);
  },
};

async function request<T>(method: string, path: string, body: object | undefined, schema: z.ZodType<T>): Promise<T> {
  const response = await call(method, path, body);
  return schema.parse(await response.json());
}

async function call(method: string, path: string, body: object | undefined): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      // Another site cannot send this header, so the API knows that the request comes from our own pages.
      "X-CompileX": "1",
      ...(body && { "Content-Type": "application/json" }),
    },
    ...(body && { body: JSON.stringify(body) }),
  }).catch(() => {
    throw new ApiError("offline", "CompileX cannot be reached. Please check your connection and try again.");
  });
  if (!response.ok) throw await readError(response);
  return response;
}

async function readError(response: Response): Promise<ApiError> {
  const body = errorBodySchema.safeParse(await response.json().catch(() => null));
  if (!body.success) return new ApiError("internal_error", "Something went wrong on our side. Please try again.");
  const { code, message, fields } = body.data.error;
  return new ApiError(code, message, fields);
}

export function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please reload the page and try again.";
}
