import { randomUUID } from "node:crypto";
import { noLinks, type SignInResult, type SignUpRole } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { liveScope } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import type { OpenSession, SessionService } from "../sessions.ts";
import { suggestUsername } from "./usernames.ts";

/** What every way to sign in ends with. */
export interface Entry {
  session: OpenSession;
  result: SignInResult;
}

export interface EntryService {
  /** Lets a person in whose login was just proved. Creates the CompileX account when it is their first time here. */
  enter(login: { subject: string; email: string }, options: EntryOptions): Promise<Entry>;
}

export interface EntryOptions {
  deviceLabel: string;
  /** Chosen at the sign-up. Without them, a new account is asked for them on the welcome page. */
  profile?: { displayName: string; role: SignUpRole } | undefined;
}

interface Dependencies {
  repositories: Repositories;
  sessions: SessionService;
  clock: Clock;
  /** What a new employer finds on the first day. */
  addPractice: (user: User) => void;
}

export function createEntryService({ repositories: { users, twoFactor }, sessions, clock, addPractice }: Dependencies): EntryService {
  return {
    async enter({ subject, email }, { deviceLabel, profile }) {
      const user = (await users.findBySubject(subject)) ?? (await createUser(subject, email, profile));
      if (user.status === "suspended") {
        throw new AppError("not_allowed", "This account is suspended. Please contact us if you think that is wrong.");
      }
      if (user.email !== email) await users.update(liveScope, user.id, { email });

      const needsSecondStep = Boolean((await twoFactor.find(user.id))?.enabledAt);
      const session = await sessions.open(user, {
        state: needsSecondStep ? "pending_second_step" : "active",
        deviceLabel,
      });
      return { session, result: { next: needsSecondStep ? "second_step" : "done" } };
    },
  };

  async function createUser(subject: string, email: string, profile: EntryOptions["profile"]): Promise<User> {
    const displayName = profile?.displayName ?? "New member";
    for (;;) {
      const outcome = await users.create(liveScope, {
        id: randomUUID(),
        authSubject: subject,
        email,
        role: profile?.role ?? "learner",
        status: "active",
        isSample: false,
        username: suggestUsername(displayName),
        displayName,
        bio: "",
        links: noLinks,
        isPublic: true,
        welcomedAt: profile ? clock() : null,
        createdAt: clock(),
      });
      // "login_taken": the same person signed in twice at the same moment, and the other request was first.
      const user = outcome === "username_taken" ? null : await users.findBySubject(subject);
      if (outcome === "created" && user) addPractice(user);
      if (user) return user;
    }
  }
}
