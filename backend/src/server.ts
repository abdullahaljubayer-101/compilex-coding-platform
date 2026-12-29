import express from "express";
import { readEnvironment } from "./config/environment.ts";
import { createContainer } from "./container.ts";
import { setUpApp } from "./http/app.ts";
import { consoleLogger } from "./http/logger.ts";
import { createRouter } from "./http/router.ts";
import { createRoutes } from "./http/routes/index.ts";
import { createCookieJar } from "./http/session-cookie.ts";

const environment = readEnvironment(process.env);
const services = createContainer(environment, consoleLogger);
const isLive = environment.NODE_ENV === "production";
const router = createRouter(createRoutes(services), {
  sessions: services.sessions,
  sessionCookie: createCookieJar("compilex", isLive),
  visitCookie: createCookieJar("compilex-visit", isLive),
  cronSecret: environment.CRON_SECRET,
  // On a computer too, so the browser tests can play many visitors from different networks.
  trustsAddressHeader: environment.VERCEL !== undefined || !isLive,
});
// Vercel finds the start file by looking for the import of Express in it.
const app = setUpApp(express(), { logger: consoleLogger, routes: [router] });

app.listen(environment.PORT, () => {
  const storage = environment.DATABASE_URL ? "Postgres" : "memory, so everything is gone after a restart";
  console.log(`API listening on http://localhost:${environment.PORT}/api, data in ${storage}`);
});
