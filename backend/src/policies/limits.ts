export interface Limit {
  name: string;
  max: number;
  seconds: number;
  /** What was used up, when it is not the fault of the person who asks. */
  reason?: string;
}

const minutes = (count: number) => count * 60;
const hours = (count: number) => minutes(60) * count;
const day = hours(24);

const noMoreEmails = "Our free email service has reached its limit for today.";

const noMoreFiles = "Our free file storage has reached its limit for today.";

/** How often something may happen. Limits per address are generous, because many people can share one. */
export const limits = {
  signInPerEmail: { name: "sign-in:email", max: 10, seconds: minutes(15) },
  signInPerIp: { name: "sign-in:ip", max: 60, seconds: minutes(15) },
  codesPerEmail: { name: "codes:email", max: 3, seconds: minutes(15) },
  codesPerEmailAndDay: { name: "codes:email-day", max: 10, seconds: day },
  /** Gmail stops at about 500 emails a day. The rest is for short notices, like "Your password was changed". */
  codesPerDay: { name: "codes:everyone", max: 300, seconds: day, reason: noMoreEmails },
  /** The other 120 are only for people who want to get into the account that they have. */
  signUpCodesPerDay: { name: "codes:sign-ups", max: 180, seconds: day, reason: noMoreEmails },
  codesPerIp: { name: "codes:ip", max: 30, seconds: hours(1) },
  /** Without it, one address could use up the codes of everybody within a day. */
  codesPerIpAndDay: { name: "codes:ip-day", max: 40, seconds: day },
  codeTriesPerIp: { name: "code-tries:ip", max: 100, seconds: hours(1) },
  secondStepPerUser: { name: "second-step:user", max: 10, seconds: minutes(15) },
  passwordChecksPerUser: { name: "password-checks:user", max: 10, seconds: minutes(15) },
  /** Saved results cost nothing, but they must not come without an end. The free computing time has its own limits. */
  runsPerUser: { name: "runs:user", max: 30, seconds: minutes(1) },
  /** The day has its own limits, in `ai-budgets.ts`. */
  questionsPerUser: { name: "questions:user", max: 6, seconds: minutes(1) },
  /** The editor saves a draft about every two seconds while somebody types. */
  savesPerUser: { name: "saves:user", max: 60, seconds: minutes(1) },
  /** Each of these leaves a line that stays, in the audit log or in the history of an application. */
  loggedChangesPerUser: { name: "logged-changes:user", max: 300, seconds: day },
  /** The file with all jobs is larger than a page, and nobody needs it often. */
  exportsPerIp: { name: "exports:ip", max: 20, seconds: minutes(10) },
  applicationsPerUser: { name: "applications:user", max: 20, seconds: day },
  applicationsPerIp: { name: "applications:ip", max: 60, seconds: day },
  uploadsPerUser: { name: "uploads:user", max: 10, seconds: day },
  uploadsPerIp: { name: "uploads:ip", max: 30, seconds: day },
  /** The free file storage is shared with other apps, and sends at most 5 GB a month. */
  uploadsPerDay: { name: "uploads:everyone", max: 200, seconds: day, reason: noMoreFiles },
  downloadsPerUser: { name: "downloads:user", max: 60, seconds: hours(1) },
  downloadsPerDay: { name: "downloads:everyone", max: 500, seconds: day, reason: noMoreFiles },
  demoVisitsPerIp: { name: "demo-visits:ip", max: 30, seconds: day },
} as const satisfies Record<string, Limit>;

export const demoLimits = {
  openVisits: 300,
  /** Every visit ends after this time, also when the nightly job did not run. */
  hours: 24,
  /** The nightly job also removes visits that nobody used for this time. */
  quietHours: 2,
};

/** In bytes, for all drafts of one person together. Hundreds of real drafts fit, but nobody can store files as drafts. */
export const draftLimits = { perUser: 400_000, perDemoUser: 60_000 };

export const cvLimits = {
  /** How many own files somebody can keep. */
  perUser: 5,
  perDemoUser: 2,
  /** All files together. The free storage holds 1 GB, and other apps need some of it too. */
  totalBytes: 500 * 1024 * 1024,
  linkSeconds: 60,
};

export const maxTriesPerCode = 5;
