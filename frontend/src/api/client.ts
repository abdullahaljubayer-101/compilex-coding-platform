import { errorBodySchema, jobEventSchema, type ErrorBody, type ErrorCode, type JobEvent } from "@compilex/shared";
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
  put: <T>(path: string, body: object, schema: z.ZodType<T>) => request("PUT", path, body, schema),
  /** Sends a file as it is, without a form around it. */
  upload: async <T>(path: string, file: File, schema: z.ZodType<T>): Promise<T> => {
    const headers = { "Content-Type": file.type || "application/octet-stream", "X-File-Name": encodeURIComponent(file.name) };
    const response = await call("POST", path, undefined, { headers, body: file });
    return schema.parse(await response.json());
  },
  events: streamEvents,
  /** For calls that answer with nothing. */
  send: async (method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body: object = {}): Promise<void> => {
    await call(method, path, body);
  },
  /** The same, but the browser finishes it also when the page closes meanwhile. Only for small texts. */
  sendAndLeave: async (method: "PUT" | "DELETE", path: string, body: object = {}): Promise<void> => {
    await call(method, path, body, { keepalive: true });
  },
};

async function request<T>(method: string, path: string, body: object | undefined, schema: z.ZodType<T>): Promise<T> {
  const response = await call(method, path, body);
  return schema.parse(await response.json());
}

/** For work that takes a while. The API sends one JSON object on each line, as soon as something happens. */
async function* streamEvents<Result>(
  path: string,
  body: object,
  resultSchema: z.ZodType<Result>,
  signal: AbortSignal,
): AsyncGenerator<JobEvent<Result>> {
  const schema = jobEventSchema(resultSchema) as z.ZodType<JobEvent<Result> | (ErrorBody & { event: "failed" })>;
  const lost = new ApiError("offline", "The connection was lost before the result arrived. Please try again.");
  const response = await call("POST", path, body, { signal });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read().catch(() => {
      throw lost;
    });
    if (done) return;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) {
      const event = schema.parse(JSON.parse(line));
      if (event.event === "failed") throw toApiError(event);
      yield event;
    }
  }
}

type CallOptions = Pick<RequestInit, "signal" | "keepalive" | "body"> & { headers?: Record<string, string> };

async function call(method: string, path: string, body: object | undefined, { headers, ...options }: CallOptions = {}): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      // Another site cannot send this header, so the API knows that the request comes from our own pages.
      "X-CompileX": "1",
      ...(body && { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body && { body: JSON.stringify(body) }),
    ...options,
  }).catch(() => {
    throw new ApiError("offline", "CompileX cannot be reached. Please check your connection and try again.");
  });
  if (!response.ok) throw await readError(response);
  return response;
}

async function readError(response: Response): Promise<ApiError> {
  return toApiError(await response.json().catch(() => null));
}

function toApiError(answer: unknown): ApiError {
  const body = errorBodySchema.safeParse(answer);
  if (!body.success) return new ApiError("internal_error", "Something went wrong on our side. Please try again.");
  const { code, message, fields } = body.data.error;
  return new ApiError(code, message, fields);
}

export function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please reload the page and try again.";
}
