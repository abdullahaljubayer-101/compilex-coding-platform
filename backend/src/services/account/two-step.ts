import type { RecoveryCodes, StartTwoStep, TwoStepStatus } from "@compilex/shared";
import { AppError, fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { RunInBackground } from "../../ports/background.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import { emails } from "../emails/contents.ts";
import type { Limiter } from "../limiter.ts";
import type { Mailer } from "../mailer.ts";
import type { Secrets } from "../secrets.ts";
import type { CurrentSession, OpenSession, SessionService } from "../sessions.ts";
import { authenticatorUri, newAuthenticatorSecret, newRecoveryCodes, stepOfCode } from "./authenticator.ts";
import type { RequirePassword } from "./password-check.ts";

/** Two-step sign-in with an authenticator app. It is our own, because the login service is shared with other apps. */
export interface TwoStepService {
  status(user: User): Promise<TwoStepStatus>;
  /** Asks for the password and makes a new secret. Nothing changes until a code proves that the app has it. */
  start(user: User, input: { password: string }): Promise<StartTwoStep>;
  /** Turns it on and ends the other sessions, because they never passed the second step. */
  confirm(current: CurrentSession, code: string): Promise<RecoveryCodes>;
  stop(user: User, input: { password: string; code: string }): Promise<void>;

  /** Finishes a sign-in. The half-open session is replaced by a new one. */
  finishSignIn(current: CurrentSession, code: string, deviceLabel: string): Promise<OpenSession>;
  /** Accepts a code of the app or a recovery code, each of them once. */
  requireCode(user: User, code: string): Promise<void>;
}

interface Dependencies {
  database: Database;
  sessions: SessionService;
  secrets: Secrets;
  limiter: Limiter;
  mailer: Mailer;
  clock: Clock;
  requirePassword: RequirePassword;
  runInBackground: RunInBackground;
}

export function createTwoStepService(dependencies: Dependencies): TwoStepService {
  const { sessions, secrets, limiter, mailer, clock, requirePassword, runInBackground } = dependencies;
  const { twoFactor, sessions: openSessions } = dependencies.database.repositories;

  const hashRecoveryCode = (user: User, code: string) =>
    secrets.hash("recovery-code", user.id, code.replaceAll("-", ""));

  async function requireCode(user: User, code: string) {
    await limiter.take(limits.secondStepPerUser, user.id);
    const isRight = /^\d{6}$/.test(code)
      ? await useAppCode(user, code)
      : await twoFactor.useRecoveryCode(user.id, hashRecoveryCode(user, code), clock());
    if (!isRight) throw wrongAppCode();
  }

  async function useAppCode(user: User, code: string): Promise<boolean> {
    const settings = await twoFactor.find(user.id);
    if (!settings?.enabledAt) return false;
    const step = stepOfCode(secrets.decrypt(settings.secretEncrypted), code, clock());
    return step !== null && (await twoFactor.claimStep(user.id, step));
  }

  return {
    requireCode,

    async status(user) {
      const settings = await twoFactor.find(user.id);
      if (!settings?.enabledAt) return { isOn: false, recoveryCodesLeft: 0 };
      return { isOn: true, recoveryCodesLeft: await twoFactor.countRecoveryCodes(user.id) };
    },

    async start(user, { password }) {
      await requirePassword(user, password);
      const secret = newAuthenticatorSecret();
      if (!(await twoFactor.start(user.id, secrets.encrypt(secret)))) throw alreadyOn();
      return { secret, uri: authenticatorUri(secret, user.email) };
    },

    async confirm({ user, session }, code) {
      await limiter.take(limits.secondStepPerUser, user.id);
      const settings = await twoFactor.find(user.id);
      if (!settings) throw fieldError("code", "Please start again with a new QR code.");
      const step = stepOfCode(secrets.decrypt(settings.secretEncrypted), code, clock());
      if (step === null) throw fieldError("code", "This code is wrong. Check that the time on your phone is right.");

      const recoveryCodes = newRecoveryCodes();
      const recoveryCodeHashes = recoveryCodes.map((recoveryCode) => hashRecoveryCode(user, recoveryCode));
      const isOn = await dependencies.database.transaction(({ twoFactor }) =>
        twoFactor.enable(user.id, { enabledAt: clock(), step, recoveryCodeHashes }),
      );
      if (!isOn) throw alreadyOn();

      await openSessions.removeOthers(user.id, session.tokenHash);
      runInBackground("tell about two-step sign-in", () => mailer.send(user.email, emails.twoStepOn()));
      return { recoveryCodes };
    },

    async stop(user, { password, code }) {
      await requirePassword(user, password);
      await requireCode(user, code);
      await twoFactor.remove(user.id);
      runInBackground("tell about two-step sign-in", () => mailer.send(user.email, emails.twoStepOff()));
    },

    async finishSignIn({ user }, code, deviceLabel) {
      await requireCode(user, code);
      return sessions.open(user, { state: "active", deviceLabel });
    },
  };
}

const alreadyOn = () => new AppError("invalid_input", "Two-step sign-in is already on.");
const wrongAppCode = () => fieldError("code", "This code is wrong or was already used. Wait for the next one.");
