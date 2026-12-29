import type { ErrorBody } from "@compilex/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../../app-error.ts";
import { describeError, type Logger } from "../logger.ts";

/** The type of an answer that comes line by line, while something is still going on. */
export const eventLines = "application/x-ndjson";

export const unknownRoute: RequestHandler = () => {
  throw new AppError("not_found", "This address does not exist.");
};

/** Turns every error into the one error format. It must be the last middleware. */
export function handleErrors(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _request, response, next) => {
    const requestId = String(response.locals["requestId"]);
    const appError = toAppError(error);
    if (appError.status >= 500) {
      logger.error("Request failed", { requestId, error: describeError(error) });
    }
    const body: ErrorBody = {
      error: { code: appError.code, message: appError.message, fields: appError.fields, requestId },
    };

    if (response.getHeader("Content-Type") === eventLines) {
      response.end(`${JSON.stringify({ event: "failed", ...body })}\n`);
      return;
    }
    // The answer has already started, so Express can only close the connection.
    if (response.headersSent) return next(error);

    if (appError.retryAfterSeconds !== undefined) response.setHeader("Retry-After", appError.retryAfterSeconds);
    response.status(appError.status).json(body);
  };
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) return fromZodError(error);
  // An address like "/people/%ZZ", which Express cannot read.
  if (error instanceof URIError) return new AppError("not_found", "This address does not exist.");

  if (!isWrongRequest(error)) return new AppError("internal_error", "Something went wrong on our side. Please try again.");
  switch (error.type) {
    case "entity.too.large":
      return new AppError("too_large", "This is too large to send.");
    case "entity.parse.failed":
      return new AppError("invalid_input", "The request is not valid JSON.");
    // Like an unknown way to pack the text, or a visitor who has left in the middle of it.
    default:
      return new AppError("invalid_input", "The request cannot be read.");
  }
}

function fromZodError(error: ZodError): AppError {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    fields[issue.path.join(".") || "request"] ??= issue.message;
  }
  return new AppError("invalid_input", "Please check the marked fields.", { fields });
}

/** Express marks an error of its body parser like this when the visitor has sent something wrong. */
const isWrongRequest = (error: unknown): error is Error & { type?: string } => error instanceof Error && "expose" in error && error.expose === true;
