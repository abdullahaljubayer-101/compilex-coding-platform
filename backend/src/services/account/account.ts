import { AppError, fieldError } from "../../app-error.ts";
import type { Devices } from "@compilex/shared";
import { liveScope } from "../../policies/scope.ts";
import type { AuthProvider } from "../../ports/auth-provider.ts";
import type { RunInBackground } from "../../ports/background.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import { emails } from "../emails/contents.ts";
import type { CvService } from "../jobs/cvs.ts";
import type { Mailer } from "../mailer.ts";
import type { CurrentSession } from "../sessions.ts";
import type { RequirePassword } from "./password-check.ts";
import { refusePassword } from "./refused-password.ts";
import type { TwoStepService } from "./two-step.ts";

export interface AccountService {
  /** Changes the login that other apps may share, and ends all other sessions. */
  changePassword(current: CurrentSession, input: { currentPassword: string; newPassword: string }): Promise<void>;
  listDevices(current: CurrentSession): Promise<Devices>;
  signOutOthers(current: CurrentSession): Promise<{ count: number }>;
  /** Removes everything of this person from CompileX. The login itself stays, because other apps may use it. */
  remove(current: CurrentSession, input: { password: string; code?: string | undefined }): Promise<void>;
}

interface Dependencies {
  database: Database;
  auth: AuthProvider;
  twoStep: TwoStepService;
  mailer: Mailer;
  cvs: Pick<CvService, "cleanUp">;
  clock: Clock;
  requirePassword: RequirePassword;
  runInBackground: RunInBackground;
}

export function createAccountService(dependencies: Dependencies): AccountService {
  const { database, auth, twoStep, mailer, cvs, clock, requirePassword, runInBackground } = dependencies;
  const { sessions } = database.repositories;

  return {
    async changePassword({ user, session }, { currentPassword, newPassword }) {
      await requirePassword(user, currentPassword, "currentPassword");
      if (newPassword === currentPassword) throw fieldError("newPassword", "This is your password already.");

      await auth.setPassword(subjectOf(user), newPassword).catch((error: unknown) => refusePassword(error, "newPassword"));
      await sessions.removeOthers(user.id, session.tokenHash);
      runInBackground("tell about a new password", () => mailer.send(user.email, emails.passwordChanged()));
    },

    async listDevices({ user, session }) {
      const open = await sessions.list(user.id, clock());
      const devices = open
        .filter(({ state }) => state === "active")
        .map(({ tokenHash, deviceLabel, createdAt, lastUsedAt }) => ({
          label: deviceLabel,
          signedInAt: createdAt.toISOString(),
          lastUsedAt: lastUsedAt.toISOString(),
          isThisOne: tokenHash === session.tokenHash,
        }));
      return { devices };
    },

    async signOutOthers({ user, session }) {
      return { count: await sessions.removeOthers(user.id, session.tokenHash) };
    },

    async remove({ user, hasTwoStep }, { password, code }) {
      await requirePassword(user, password);
      if (hasTwoStep) {
        if (code === undefined) throw fieldError("code", "Enter a code from your authenticator app.");
        await twoStep.requireCode(user, code);
      }
      await database.transaction(async ({ users }) => {
        const admins = await users.lockAdmins(user.workspaceId);
        if (admins.length === 1 && admins[0] === user.id) {
          throw new AppError("invalid_input", "You are the only admin. Please make somebody else an admin first.");
        }
        await users.remove(liveScope, user.id);
      });
      runInBackground("remove the files of a deleted account", cvs.cleanUp);
      runInBackground("tell about a deleted account", () => mailer.send(user.email, emails.accountDeleted()));
    },
  };
}

function subjectOf({ authSubject }: User): string {
  if (authSubject === null) throw new Error("Only real accounts have a login");
  return authSubject;
}
