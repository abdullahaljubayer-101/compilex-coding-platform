import type { User } from "../ports/user-repository.ts";
import { liveWorkspace } from "../ports/scope.ts";

/** Everyone who can call the API. A demo role is a kind of its own, so no rule can forget the demo. */
export const callerKinds = [
  "signed_out",
  /** The password was right, but the code of the authenticator app is still missing. */
  "half_signed_in",
  "learner",
  "employer",
  "admin",
  "demo_learner",
  "demo_employer",
  "demo_admin",
] as const;
export type CallerKind = (typeof callerKinds)[number];

const everyone = callerKinds;
const real = ["learner", "employer", "admin"] as const;
const demo = ["demo_learner", "demo_employer", "demo_admin"] as const;
const signedIn = [...real, ...demo] as const;

/**
 * Who may do what. Every route names one of these actions, and a route without one cannot be written.
 * Which rows the caller then sees is decided by `scope.ts`, and "only your own" by the service.
 */
export const permissions = {
  "health.check": everyone,
  "reference.read": everyone,
  "account.look": everyone,
  "account.sign_in": everyone,
  "account.second_step": ["half_signed_in"],
  "account.sign_out": ["half_signed_in", ...signedIn],
  "account.edit_profile": signedIn,
  "account.devices": signedIn,
  /** Password, two-step sign-in and deleting the account. Demo accounts have no login that could change. */
  "account.secure": real,
  "people.read": everyone,
  "ranking.read": everyone,
  /** Following is about points, so it is for the people who solve problems. */
  "people.follow": ["learner", "admin", "demo_learner", "demo_admin"],
  /** The compiler page. Demo visitors have their own part of the free computing time. */
  "code.run": signedIn,
  "practice.read": everyone,
  /** Employers look for people here. Only learners and admins hand in answers. Who gets points is said by `canEarn`. */
  "practice.solve": ["learner", "admin", "demo_learner", "demo_admin"],
  /** Own drafts, bookmarks and past answers. */
  "practice.keep": signedIn,
  "learning.read": everyone,
  /** Starting and saving courses, and quizzes. Employers and admins keep their progress too, but get no points for it. */
  "learning.keep": signedIn,
  "jobs.read": everyone,
  "jobs.apply": ["learner", "demo_learner"],
  "jobs.post": ["employer", "demo_employer"],
  /** Asks for the CV of an application. Whose application it is, is checked by the service. */
  "cv.link": ["learner", "employer", "demo_learner", "demo_employer"],
  /** Uses such a link, which works for one person only. */
  "cv.read": signedIn,
  /** Questions to the AI companies, and the own chats. */
  "assistant.use": signedIn,
  "demo.enter": everyone,
  "demo.use": demo,
  "admin.users.read": ["admin", "demo_admin"],
  "admin.users.change": ["admin", "demo_admin"],
  "admin.numbers.read": ["admin", "demo_admin"],
  "admin.audit.read": ["admin", "demo_admin"],
  "admin.content.read": ["admin", "demo_admin"],
  "admin.content.change": ["admin", "demo_admin"],
  "admin.jobs.read": ["admin", "demo_admin"],
  "admin.jobs.decide": ["admin", "demo_admin"],
  /** Every opening is written down. */
  "admin.cv.open": ["admin", "demo_admin"],
} as const satisfies Record<string, readonly CallerKind[]>;

export type Action = keyof typeof permissions;

export function isAllowed(kind: CallerKind, action: Action): boolean {
  return (permissions[action] as readonly CallerKind[]).includes(kind);
}

/** A demo visitor who is refused something that a real account may do gets a better explanation. */
export function isOnlyForRealAccounts(kind: CallerKind, action: Action): boolean {
  const realKind = kind.replace(/^demo_/, "") as CallerKind;
  return realKind !== kind && !isAllowed(kind, action) && isAllowed(realKind, action);
}

/** Admins can read personal data, so a stolen password alone must not open the admin area. */
export function needsTwoStepFirst(kind: CallerKind, action: Action, hasTwoStep: boolean): boolean {
  return kind === "admin" && action.startsWith("admin.") && !hasTwoStep;
}

/** Points, badges and a place on the leaderboard are for learners. Admins try the problems to look after them. */
export const canEarn = ({ role }: Pick<User, "role">) => role === "learner";

export const isDemoUser = (user: User) => user.workspaceId !== liveWorkspace;

export function kindOf(user: User): CallerKind {
  return isDemoUser(user) ? `demo_${user.role}` : user.role;
}
