export interface Limit {
  name: string;
  max: number;
  seconds: number;
}

const minutes = (count: number) => count * 60;
const hours = (count: number) => minutes(60) * count;
const day = hours(24);

/** How often something may happen. Limits per address are generous, because many people can share one. */
export const limits = {
  signInPerEmail: { name: "sign-in:email", max: 10, seconds: minutes(15) },
  signInPerIp: { name: "sign-in:ip", max: 60, seconds: minutes(15) },
  codesPerEmail: { name: "codes:email", max: 3, seconds: minutes(15) },
  codesPerEmailAndDay: { name: "codes:email-day", max: 10, seconds: day },
  codesPerIp: { name: "codes:ip", max: 30, seconds: hours(1) },
  codeTriesPerIp: { name: "code-tries:ip", max: 100, seconds: hours(1) },
  secondStepPerUser: { name: "second-step:user", max: 10, seconds: minutes(15) },
  passwordChecksPerUser: { name: "password-checks:user", max: 10, seconds: minutes(15) },
  /** Gmail stops at about 500 a day for the whole mail account. */
  emailsPerDay: { name: "emails", max: 300, seconds: day },
} as const satisfies Record<string, Limit>;

export const maxTriesPerCode = 5;
