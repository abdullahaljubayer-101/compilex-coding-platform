import { randomBytes } from "node:crypto";
import { attachDatabasePool, waitUntil } from "@vercel/functions";
import { createFreeModels } from "./adapters/ai/free-models.ts";
import { createEmailFolder } from "./adapters/local/email-folder.ts";
import { createStandInAi } from "./adapters/local/stand-in-ai.ts";
import { createMemoryAuthProvider } from "./adapters/memory/auth-provider.ts";
import { createMemoryDatabase } from "./adapters/memory/database.ts";
import { createMemoryFileStorage } from "./adapters/memory/file-storage.ts";
import { createUnavailableCodeRunner } from "./adapters/runner/unavailable.ts";
import { createDockerCodeRunner } from "./adapters/runner/docker.ts";
import { createSandboxCodeRunner } from "./adapters/runner/vercel-sandbox.ts";
import { createKyselyForPool, createPool } from "./adapters/postgres/connection.ts";
import { createPostgresDatabase } from "./adapters/postgres/database.ts";
import { createSmtpEmailSender } from "./adapters/smtp/email-sender.ts";
import { createSupabaseAuthProvider } from "./adapters/supabase/auth-provider.ts";
import { createSupabaseFileStorage } from "./adapters/supabase/file-storage.ts";
import type { Environment } from "./config/environment.ts";
import { describeError, type Logger } from "./http/logger.ts";
import type { AiProvider } from "./ports/ai-provider.ts";
import type { AuthProvider } from "./ports/auth-provider.ts";
import type { RunInBackground } from "./ports/background.ts";
import type { Clock } from "./ports/clock.ts";
import type { CodeRunner } from "./ports/code-runner.ts";
import type { Database } from "./ports/database.ts";
import type { EmailSender } from "./ports/email-sender.ts";
import type { FileStorage } from "./ports/file-storage.ts";
import { createServices, type Services } from "./services/index.ts";

/**
 * The one place that knows which adapter stands behind each interface.
 * What is not set gets a stand-in for development. The settings check makes sure that this never happens in production.
 */
export function createContainer(environment: Environment, logger: Logger): Services {
  const runInBackground = createBackgroundRunner(environment, logger);
  const clock = () => new Date();
  const services = createServices(
    {
      database: chooseDatabase(environment, logger),
      auth: chooseAuthProvider(environment),
      emailSender: chooseEmailSender(environment),
      codeRunner: chooseCodeRunner(environment),
      fileStorage: chooseFileStorage(environment),
      aiProviders: chooseAiProviders(environment, clock),
      clock,
      runInBackground,
    },
    {
      siteUrl: environment.APP_URL ?? "http://localhost:5173",
      testSeed: environment.JUDGE_TEST_SEED ?? "only for development",
      keys: {
        hashKey: environment.SESSION_SECRET ?? randomBytes(32).toString("hex"),
        encryptionKey: environment.ENCRYPTION_KEY ?? randomBytes(32),
      },
    },
  );
  // A real database gets its sample world from `npm run seed`. The one in memory starts empty each time.
  if (!environment.DATABASE_URL) runInBackground("add the sample world", () => services.sampleWorld.save());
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

/** The private bucket for the CVs. `docs/DATABASE.md` says how to make it. */
const bucket = "compilex";

function chooseFileStorage({ SUPABASE_URL, SUPABASE_SECRET_KEY }: Environment): FileStorage {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return createMemoryFileStorage();
  return createSupabaseFileStorage({ url: SUPABASE_URL, secretKey: SUPABASE_SECRET_KEY }, bucket);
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

const isLive = ({ NODE_ENV, VERCEL }: Environment) => NODE_ENV === "production" || VERCEL !== undefined;

/** Without a key, the live site says that it has no assistant. A test answer must never look like a real one there. */
function chooseAiProviders(environment: Environment, clock: Clock): AiProvider[] {
  const models = createFreeModels(environment, clock);
  return models.length > 0 || isLive(environment) ? models : [createStandInAi()];
}

/** Code of visitors never runs in this process. Without a machine for it, the site says that it cannot run code. */
function chooseCodeRunner(environment: Environment): CodeRunner {
  if (!isLive(environment)) return createDockerCodeRunner(environment);
  if (!environment.JUDGE_SNAPSHOT_ID) return createUnavailableCodeRunner();
  return createSandboxCodeRunner({ snapshotId: environment.JUDGE_SNAPSHOT_ID });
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
