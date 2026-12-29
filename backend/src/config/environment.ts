import { z } from "zod";

const localHosts = ["localhost", "127.0.0.1", "[::1]"];

const databaseUrl = z.url({ protocol: /^postgres(ql)?$/ });

/** Hosting pages often store a certificate on one line, with `\n` written out. */
const certificate = z
  .string()
  .transform((text) => text.replaceAll("\\n", "\n").trim())
  .pipe(z.string().startsWith("-----BEGIN CERTIFICATE-----"));

/** Without these, a live site would lose its accounts, send no emails or use keys that everyone knows. */
const neededInProduction = [
  "DATABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "SESSION_SECRET",
  "ENCRYPTION_KEY",
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "APP_URL",
  "CRON_SECRET",
] as const;

const encryptionKey = z.base64().transform((text) => Buffer.from(text, "base64"));

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** Set by Vercel itself. */
    VERCEL: z.string().optional(),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_URL: databaseUrl.optional(),
    DATABASE_CA_CERT: certificate.optional(),
    /** Supabase recommends one connection for each serverless instance. */
    DATABASE_MAX_CONNECTIONS: z.coerce.number().int().min(1).max(10).default(1),
    /** Address of the website. The emails show it. */
    APP_URL: z.url({ protocol: /^https?$/ }).optional(),
    SUPABASE_URL: z.url({ protocol: /^https$/ }).optional(),
    SUPABASE_SECRET_KEY: z.string().optional(),
    SESSION_SECRET: z.string().min(32).optional(),
    ENCRYPTION_KEY: encryptionKey.refine((key) => key.length === 32, "Needs 32 bytes").optional(),
    GMAIL_USER: z.email().optional(),
    GMAIL_APP_PASSWORD: z.string().optional(),
    /** Vercel sends it with each call of the nightly job. */
    CRON_SECRET: z.string().min(16).optional(),
    /** The prepared machine for code of visitors. Without it, the live site says that running code is not available. */
    JUDGE_SNAPSHOT_ID: z.string().optional(),
    /** The hidden tests are made from it. */
    JUDGE_TEST_SEED: z.string().min(32).optional(),
    /** Free AI companies for the assistant. Each one is optional. Without any, the live site says that it has no assistant. */
    AI_GATEWAY_API_KEY: z.string().optional(),
    GROQ_API_KEY: z.string().optional(),
    OPENROUTER_API_KEY: z.string().optional(),
    GEMINI_API_KEY: z.string().optional(),
    /** It is a part of an address, so nothing else may be in it. */
    CLOUDFLARE_ACCOUNT_ID: z.string().regex(/^[0-9a-f]{32}$/).optional(),
    CLOUDFLARE_AI_TOKEN: z.string().optional(),
    /** Where emails are saved as files when no mail account is set. */
    EMAIL_FOLDER: z.string().default(".emails"),
  })
  .superRefine((values, context) => {
    if (values.NODE_ENV === "production") {
      for (const name of neededInProduction.filter((name) => !values[name])) {
        context.addIssue({ code: "custom", path: [name], message: "Needed in production" });
      }
    }
    if (values.JUDGE_SNAPSHOT_ID && !values.JUDGE_TEST_SEED) {
      context.addIssue({ code: "custom", path: ["JUDGE_TEST_SEED"], message: "Needed together with JUDGE_SNAPSHOT_ID" });
    }
    const cloudflare = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_AI_TOKEN"] as const;
    const missing = cloudflare.filter((name) => !values[name]);
    if (missing.length === 1) context.addIssue({ code: "custom", path: missing, message: "Both are needed together" });
    requireCertificate(values.DATABASE_URL, values.DATABASE_CA_CERT, context);
  });

const migrationEnvironmentSchema = z
  .object({ MIGRATION_DATABASE_URL: databaseUrl, DATABASE_CA_CERT: certificate.optional() })
  .superRefine((values, context) => {
    requireCertificate(values.MIGRATION_DATABASE_URL, values.DATABASE_CA_CERT, context);
  });

export type Environment = z.infer<typeof environmentSchema>;
export type MigrationEnvironment = z.infer<typeof migrationEnvironmentSchema>;

/** Reads the settings once at the start, so a wrong value stops the app at once and not in the middle of a request. */
export function readEnvironment(variables: NodeJS.ProcessEnv): Environment {
  return parse(environmentSchema, variables);
}

export function readMigrationEnvironment(variables: NodeJS.ProcessEnv): MigrationEnvironment {
  return parse(migrationEnvironmentSchema, variables);
}

/** A database on another computer is only reached with encryption and a checked server. */
function requireCertificate(url: string | undefined, caCertificate: string | undefined, context: z.RefinementCtx) {
  const host = url && URL.parse(url)?.hostname;
  if (host && !localHosts.includes(host) && !caCertificate) {
    context.addIssue({ code: "custom", path: ["DATABASE_CA_CERT"], message: "Needed for a remote database" });
  }
}

function parse<T>(schema: z.ZodType<T>, variables: NodeJS.ProcessEnv): T {
  // An empty line in an .env file means "not set".
  const filled = Object.fromEntries(Object.entries(variables).filter(([, value]) => value !== ""));
  const result = schema.safeParse(filled);
  if (result.success) return result.data;

  // Names only. A value could be a secret.
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
  throw new Error(`These environment variables are missing or wrong: ${names.join(", ")}`);
}
