import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

/** Gives each request an id. It is in the answer and in the log, so a person can report a problem without details. */
export const requestId: RequestHandler = (_request, response, next) => {
  const id = randomUUID();
  response.locals["requestId"] = id;
  response.setHeader("X-Request-Id", id);
  next();
};
