import { randomBytes } from "node:crypto";
import { attachDatabasePool, waitUntil } from "@vercel/functions";
import { createEmailFolder } from "./adapters/local/email-folder.ts";
import { createMemoryAuthProvider } from "./adapters/memory/auth-provider.ts";
import { createMemoryDatabase } from "./adapters/memory/database.ts";
import { createKyselyForPool, createPool } from "./adapters/postgres/connection.ts";
import { createPostgresDatabase } from "./adapters/postgres/database.ts";
import { createSmtpEmailSender } from "./adapters/smtp/email-sender.ts";
import { createSupabaseAuthProvider } from "./adapters/supabase/auth-provider.ts";
import type { Environment } from "./config/environment.ts";
import { describeError, type Logger } from "./http/logger.ts";
import type { AuthProvider } from "./ports/auth-provider.ts";
import type { RunInBackground } from "./ports/background.ts";
import type { Database } from "./ports/database.ts";
import type { EmailSender } from "./ports/email-sender.ts";
import { createServices, type Services } from "./services/index.ts";

/**
 * The one place that knows which adapter stands behind each interface.
 * What is not set gets a stand-in for development. The settings check makes sure that this never happens in production.
 */
export function createContainer(environment: Environment, logger: Logger): Services {
  const runInBackground = createBackgroundRunner(environment, logger);
  const services = createServices(
    {
      database: chooseDatabase(environment, logger),
      auth: chooseAuthProvider(environment),
      emailSender: chooseEmailSender(environment),
      clock: () => new Date(),
      runInBackground,
    },
    {
      siteUrl: environment.APP_URL ?? "http://localhost:5173",
      keys: {
        hashKey: environment.SESSION_SECRET ?? randomBytes(32).toString("hex"),
        encryptionKey: environment.ENCRYPTION_KEY ?? randomBytes(32),
      },
    },
  );
  // A real database gets its sample world from `npm run seed`. The one in memory starts empty each time.
  if (!environment.DATABASE_URL) runInBackground("add the sample world", () => services.samplePeople.save());
  return services;
}

function chooseDatabase(environment: Environment, logger: Logger): Database {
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

function chooseAuthProvider({ SUPABASE_URL, SUPABASE_SECRET_KEY }: Environment): AuthProvider {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return createMemoryAuthProvider();
  return createSupabaseAuthProvider({ url: SUPABASE_URL, secretKey: SUPABASE_SECRET_KEY });
}

function chooseEmailSender({ GMAIL_USER, GMAIL_APP_PASSWORD, EMAIL_FOLDER }: Environment): EmailSender {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return createEmailFolder(EMAIL_FOLDER);
  return createSmtpEmailSender({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    user: GMAIL_USER,
    password: GMAIL_APP_PASSWORD,
  });
}

function createBackgroundRunner(environment: Environment, logger: Logger): RunInBackground {
  return (name, work) => {
    const done = work().catch((error: unknown) => {
      logger.error("Background work failed", { name, error: describeError(error) });
    });
    // Without this, Vercel could pause the instance as soon as the answer is sent.
    if (environment.VERCEL) waitUntil(done);
  };
}
