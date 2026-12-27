import type { AuthProvider } from "../ports/auth-provider.ts";
import type { RunInBackground } from "../ports/background.ts";
import type { Clock } from "../ports/clock.ts";
import type { CodeRunner } from "../ports/code-runner.ts";
import type { Database } from "../ports/database.ts";
import type { EmailSender } from "../ports/email-sender.ts";
import { createCodeService } from "./account/codes.ts";
import { createEntryService } from "./account/entry.ts";
import { createAccountService, type AccountService } from "./account/account.ts";
import { createPasswordCheck } from "./account/password-check.ts";
import { createResetService, type ResetService } from "./account/reset.ts";
import { createSignInService, type SignInService } from "./account/sign-in.ts";
import { createSignUpService, type SignUpService } from "./account/sign-up.ts";
import { createTwoStepService, type TwoStepService } from "./account/two-step.ts";
import { createDemoService, type DemoService } from "./demo/demo.ts";
import { createCodeRunService, type CodeRunService } from "./judge/code-runs.ts";
import { createQuota } from "./judge/quota.ts";
import { createTaskService, type TaskService } from "./judge/tasks.ts";
import { createNightlyJob, type NightlyJob } from "./nightly.ts";
import { createHealthService, type HealthService } from "./health.ts";
import { createLimiter } from "./limiter.ts";
import { createMailer } from "./mailer.ts";
import { createPeopleService, type PeopleService } from "./people/people.ts";
import { createSamplePeople, type SamplePeople } from "./people/samples.ts";
import { createSecrets, type SecretKeys } from "./secrets.ts";
import { createSessionService, type SessionService } from "./sessions.ts";

/** Everything outside the business rules. `container.ts` picks the real ones and the tests bring their own. */
export interface Adapters {
  database: Database;
  auth: AuthProvider;
  emailSender: EmailSender;
  codeRunner: CodeRunner;
  clock: Clock;
  runInBackground: RunInBackground;
}

export interface Settings {
  keys: SecretKeys;
  /** Address of the website, for the emails. */
  siteUrl: string;
  /** The hidden tests are made from it. */
  testSeed: string;
  healthTimeoutMs?: number;
  /** How long a job waits for a free machine. */
  waitForMachineMs?: number;
}

export interface Services {
  health: HealthService;
  sessions: SessionService;
  signUp: SignUpService;
  signIn: SignInService;
  reset: ResetService;
  twoStep: TwoStepService;
  account: AccountService;
  people: PeopleService;
  samplePeople: SamplePeople;
  demo: DemoService;
  codeRuns: CodeRunService;
  tasks: TaskService;
  nightly: NightlyJob;
}

export function createServices(adapters: Adapters, settings: Settings): Services {
  const { database, auth, clock, runInBackground } = adapters;
  const { repositories } = database;

  const secrets = createSecrets(settings.keys);
  const limiter = createLimiter(repositories.rateLimits, secrets, clock);
  const mailer = createMailer(adapters.emailSender, settings.siteUrl);
  const sessions = createSessionService(database, clock);
  const codes = createCodeService({ challenges: repositories.challenges, limiter, secrets, clock });
  const requirePassword = createPasswordCheck(auth, limiter);
  const entry = createEntryService({ repositories, sessions, clock });

  const twoStep = createTwoStepService({
    database,
    sessions,
    secrets,
    limiter,
    mailer,
    clock,
    requirePassword,
    runInBackground,
  });

  const samplePeople = createSamplePeople(repositories, clock);
  const codeRuns = createCodeRunService({
    codeRunner: adapters.codeRunner,
    quota: createQuota(database, secrets, clock),
    limiter,
    waitForMachineMs: settings.waitForMachineMs,
  });

  return {
    health: createHealthService(database, settings.healthTimeoutMs),
    sessions,
    signUp: createSignUpService({ auth, codes, entry, mailer, runInBackground }),
    signIn: createSignInService({ auth, codes, entry, limiter, mailer, runInBackground }),
    reset: createResetService({ auth, codes, entry, mailer, repositories, runInBackground }),
    twoStep,
    account: createAccountService({ repositories, auth, twoStep, mailer, clock, requirePassword, runInBackground }),
    people: createPeopleService(repositories, clock),
    samplePeople,
    demo: createDemoService({ database, sessions, limiter, secrets, clock }),
    codeRuns,
    tasks: createTaskService({ codeRuns, savedResults: repositories.savedResults, secrets, clock, testSeed: settings.testSeed }),
    nightly: createNightlyJob({ database, samplePeople, clock }),
  };
}
