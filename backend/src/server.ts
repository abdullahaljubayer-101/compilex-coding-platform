import express from "express";
import { readEnvironment } from "./config/environment.ts";
import { createContainer } from "./container.ts";
import { setUpApp } from "./http/app.ts";
import { consoleLogger } from "./http/logger.ts";
import { createRoutes } from "./http/routes/index.ts";

const environment = readEnvironment(process.env);
const container = createContainer(environment, consoleLogger);
// Vercel finds the start file by looking for the import of Express in it.
const app = setUpApp(express(), { logger: consoleLogger, routes: createRoutes(container) });

app.listen(environment.PORT, () => {
  const storage = environment.DATABASE_URL ? "Postgres" : "memory, so everything is gone after a restart";
  console.log(`API listening on http://localhost:${environment.PORT}/api, data in ${storage}`);
});
