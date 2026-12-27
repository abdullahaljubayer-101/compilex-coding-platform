import { readEnvironment } from "./config/environment.ts";
import { createApp } from "./http/app.ts";
import { consoleLogger } from "./http/logger.ts";

const environment = readEnvironment(process.env);
const app = createApp({ logger: consoleLogger, routes: [] });

app.listen(environment.PORT, () => {
  console.log(`API listening on http://localhost:${environment.PORT}/api`);
});
