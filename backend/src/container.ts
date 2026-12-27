import { attachDatabasePool } from "@vercel/functions";
import { createMemoryDatabase } from "./adapters/memory/database.ts";
import { createKyselyForPool, createPool } from "./adapters/postgres/connection.ts";
import { createPostgresDatabase } from "./adapters/postgres/database.ts";
import type { Environment } from "./config/environment.ts";
import { describeError, type Logger } from "./http/logger.ts";
import type { Database } from "./ports/database.ts";
import { createServices, type Services } from "./services/index.ts";

/** The one place that knows which adapter stands behind each interface. */
export function createContainer(environment: Environment, logger: Logger): Services {
  return createServices({
    database: chooseDatabase(environment, logger),
    clock: () => new Date(),
  });
}

function chooseDatabase(environment: Environment, logger: Logger): Database {
  // The settings check makes sure that this never happens in production.
  if (!environment.DATABASE_URL) return createMemoryDatabase();

  const pool = createPool({
    url: environment.DATABASE_URL,
    caCertificate: environment.DATABASE_CA_CERT,
    maxConnections: environment.DATABASE_MAX_CONNECTIONS,
    onIdleError: (error) => logger.error("Lost an idle database connection", { error: describeError(error) }),
  });
  // Vercel pauses an instance between requests. This closes idle connections before the pause.
  if (environment.VERCEL) attachDatabasePool(pool);
  return createPostgresDatabase(createKyselyForPool(pool));
}
