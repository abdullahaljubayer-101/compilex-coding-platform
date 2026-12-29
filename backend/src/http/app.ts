import express, { type Express, type Router } from "express";
import type { Logger } from "./logger.ts";
import { handleErrors, unknownRoute } from "./middleware/errors.ts";
import { requestId } from "./middleware/request-id.ts";

export interface AppOptions {
  logger: Logger;
  routes: Router[];
}

export function setUpApp(app: Express, { logger, routes }: AppOptions): Express {
  app.disable("x-powered-by");

  app.use(requestId);
  app.use((_request, response, next) => {
    // Answers can belong to one person, so no browser or proxy may keep them.
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });
  // 64 KB of code and 16 KB of input grow a little when they become JSON.
  app.use(express.json({ limit: "200kb" }));

  for (const router of routes) app.use("/api", router);

  app.use(unknownRoute);
  app.use(handleErrors(logger));
  return app;
}
