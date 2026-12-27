import express, { type Express, type Router } from "express";
import type { Logger } from "./logger.ts";
import { handleErrors, unknownRoute } from "./middleware/errors.ts";
import { requestId } from "./middleware/request-id.ts";

export interface AppOptions {
  logger: Logger;
  routes: Router[];
}

export function createApp({ logger, routes }: AppOptions): Express {
  const app = express();
  app.disable("x-powered-by");

  app.use(requestId);
  app.use((_request, response, next) => {
    // Answers can belong to one person, so no browser or proxy may keep them.
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });
  app.use(express.json({ limit: "100kb" }));

  for (const router of routes) app.use("/api", router);

  app.use(unknownRoute);
  app.use(handleErrors(logger));
  return app;
}
