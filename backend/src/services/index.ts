import type { AiProvider } from "../ports/ai-provider.ts";
import type { AuthProvider } from "../ports/auth-provider.ts";
import type { RunInBackground } from "../ports/background.ts";
import type { Clock } from "../ports/clock.ts";
import type { CodeRunner } from "../ports/code-runner.ts";
import type { Database } from "../ports/database.ts";
import type { EmailSender } from "../ports/email-sender.ts";
import type { FileStorage } from "../ports/file-storage.ts";
import type { User } from "../ports/user-repository.ts";
import { createCodeService } from "./account/codes.ts";
import { createEntryService } from "./account/entry.ts";
import { createAccountService, type AccountService } from "./account/account.ts";
import { createPasswordCheck } from "./account/password-check.ts";
import { createResetService, type ResetService } from "./account/reset.ts";
import { createSignInService, type SignInService } from "./account/sign-in.ts";
import { createSignUpService, type SignUpService } from "./account/sign-up.ts";
import { createTwoStepService, type TwoStepService } from "./account/two-step.ts";
import { createAuditLogService, type AuditLogService } from "./admin/audit-log.ts";
import { createNumbersService, type NumbersService } from "./admin/numbers.ts";
import { createAllowance } from "./assistant/allowance.ts";
import { createAssistantService, type AssistantService } from "./assistant/assistant.ts";
import { createSwitchboard } from "./assistant/switchboard.ts";
import { createContentAdminService, type ContentAdminService } from "./content/content-admin.ts";
import { createContentViews } from "./content/views.ts";
import { createDemoService, type DemoService } from "./demo/demo.ts";
import { createCodeRunService, type CodeRunService } from "./judge/code-runs.ts";
import { createQuota } from "./judge/quota.ts";
import { createAnswerJudge } from "./judge/answers.ts";
import { createNightlyJob, type NightlyJob } from "./nightly.ts";
import { createHealthService, type HealthService } from "./health.ts";
import { createLimiter } from "./limiter.ts";
import { createMailer } from "./mailer.ts";
import { createApplicationService, type ApplicationService } from "./jobs/applications.ts";
import { createJobBoard, type JobBoard } from "./jobs/board.ts";
import { createCvService, type CvService } from "./jobs/cvs.ts";
import { createEmployerService, type EmployerService } from "./jobs/employer.ts";
import { createPracticeCopies } from "./jobs/practice-copies.ts";
import { createReviewService, type ReviewService } from "./jobs/reviews.ts";
import { createLearningService, type LearningService } from "./learning/learning.ts";
import { createQuizService, type QuizService } from "./learning/quizzes.ts";
import { createFollowService, type FollowService } from "./people/follows.ts";
import { createPeopleService, type PeopleService } from "./people/people.ts";
import { createUserAdminService, type UserAdminService } from "./people/user-admin.ts";
import { createCatalog } from "./practice/catalog.ts";
import { createDemoHistory } from "./practice/demo-history.ts";
import { createOwnWorkService, type OwnWorkService } from "./practice/own-work.ts";
import { createPracticeService, type PracticeService } from "./practice/practice.ts";
import { createSolutionService, type SolutionService } from "./practice/solutions.ts";
import { createWeeklyChallenges } from "./practice/weekly.ts";
import { createRankingService, type RankingService } from "./ranking/ranking.ts";
import { createRewards } from "./ranking/rewards.ts";
import { createSampleWorld, type SampleWorld } from "./sample-world.ts";
import { createSecrets, type SecretKeys } from "./secrets.ts";
import { createSessionService, type SessionService } from "./sessions.ts";

/** Everything outside the business rules. `container.ts` picks the real ones and the tests bring their own. */
export interface Adapters {
  database: Database;
  auth: AuthProvider;
  emailSender: EmailSender;
  codeRunner: CodeRunner;
  fileStorage: FileStorage;
  /** In the order in which they are asked. Without any, there is no assistant. */
  aiProviders: AiProvider[];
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
  follows: FollowService;
  sampleWorld: SampleWorld;
  demo: DemoService;
  codeRuns: CodeRunService;
  ranking: RankingService;
  practice: PracticeService;
  solutions: SolutionService;
  ownWork: OwnWorkService;
  learning: LearningService;
  quizzes: QuizService;
  jobBoard: JobBoard;
  employer: EmployerService;
  cvs: CvService;
  applications: ApplicationService;
  reviews: ReviewService;
  contentAdmin: ContentAdminService;
  auditLog: AuditLogService;
  numbers: NumbersService;
  userAdmin: UserAdminService;
  assistant: AssistantService;
  nightly: NightlyJob;
}

export function createServices(adapters: Adapters, settings: Settings): Services {
  const { database, auth, clock, runInBackground } = adapters;
  const { repositories } = database;

  const secrets = createSecrets(settings.keys);
  const limiter = createLimiter(repositories.rateLimits, secrets, clock);
  const mailer = createMailer(adapters.emailSender, settings.siteUrl);
  const sessions = createSessionService(database, clock);
  const practiceCopies = createPracticeCopies(database, clock);
  // Nobody waits for it, and the nightly job adds what could not be made.
  const addPractice = (user: User) => runInBackground("add a practice copy", () => practiceCopies.addFor(user));
  const codes = createCodeService({ challenges: repositories.challenges, limiter, secrets, clock });
  const requirePassword = createPasswordCheck(auth, limiter);
  const entry = createEntryService({ repositories, sessions, clock, addPractice });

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

  const { fileStorage } = adapters;
  const cvs = createCvService({ database, fileStorage, limiter, secrets, clock, runInBackground });

  const codeRuns = createCodeRunService({
    codeRunner: adapters.codeRunner,
    quota: createQuota(database, secrets, clock),
    limiter,
    waitForMachineMs: settings.waitForMachineMs,
  });

  const answers = createAnswerJudge({ codeRuns, savedResults: repositories.savedResults, secrets, clock });
  const catalog = createCatalog(settings.testSeed);
  const content = createContentViews(catalog, repositories.contentEdits);
  const weekly = createWeeklyChallenges(catalog, repositories);
  const rewards = createRewards(catalog);
  const ranking = createRankingService(repositories, clock);
  const people = createPeopleService({ content, ranking, repositories, clock, addPractice });
  const contentAdmin = createContentAdminService({ catalog, weekly, database, limiter, clock });
  const sampleWorld = createSampleWorld(database, catalog, weekly, clock);

  return {
    health: createHealthService(database, settings.healthTimeoutMs),
    sessions,
    signUp: createSignUpService({ auth, codes, entry, mailer, runInBackground }),
    signIn: createSignInService({ auth, codes, entry, limiter, mailer, runInBackground }),
    reset: createResetService({ auth, codes, entry, mailer, repositories, runInBackground }),
    twoStep,
    account: createAccountService({ database, auth, twoStep, mailer, cvs, clock, requirePassword, runInBackground }),
    people,
    follows: createFollowService({ people, repositories, limiter, clock }),
    sampleWorld,
    demo: createDemoService({ database, sessions, limiter, secrets, clock, addHistory: createDemoHistory(catalog, rewards) }),
    codeRuns,
    ranking,
    practice: createPracticeService({ catalog, content, weekly, ranking, repositories, clock }),
    solutions: createSolutionService({ catalog, content, weekly, answers, rewards, database, secrets, clock }),
    ownWork: createOwnWorkService({ content, repositories, limiter, clock }),
    learning: createLearningService({ content, repositories, limiter, clock }),
    quizzes: createQuizService({ content, rewards, database, limiter, clock }),
    jobBoard: createJobBoard({ repositories, limiter, clock, siteUrl: settings.siteUrl }),
    employer: createEmployerService({ database, limiter, clock }),
    cvs,
    applications: createApplicationService({ database, limiter, clock }),
    reviews: createReviewService(database, clock),
    contentAdmin,
    auditLog: createAuditLogService(repositories, contentAdmin),
    numbers: createNumbersService({ repositories, aiProviders: adapters.aiProviders, clock }),
    userAdmin: createUserAdminService({ database, limiter, clock, addPractice }),
    assistant: createAssistantService({
      ...{ database, limiter, content, clock },
      switchboard: createSwitchboard(adapters.aiProviders, repositories.aiRests, clock),
      allowance: createAllowance(database, secrets, clock),
    }),
    nightly: createNightlyJob({ database, sampleWorld, practiceCopies, cvs, clock }),
  };
}
