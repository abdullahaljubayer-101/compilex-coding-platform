import type { CodeSent } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { AuthProvider } from "../../ports/auth-provider.ts";
import type { RunInBackground } from "../../ports/background.ts";
import { emails } from "../emails/contents.ts";
import type { Limiter } from "../limiter.ts";
import type { Mailer } from "../mailer.ts";
import { wrongCode, type CodeService } from "./codes.ts";
import type { Entry, EntryService } from "./entry.ts";

/** Where a request comes from. */
export interface Visitor {
  ip: string;
  deviceLabel: string;
}

export interface SignInService {
  withPassword(input: { email: string; password: string }, visitor: Visitor): Promise<Entry>;
  sendCode(input: { email: string }, visitor: Visitor): Promise<CodeSent>;
  withCode(input: { challengeId: string; code: string }, visitor: Visitor): Promise<Entry>;
}

interface Dependencies {
  auth: AuthProvider;
  codes: CodeService;
  entry: EntryService;
  limiter: Limiter;
  mailer: Mailer;
  runInBackground: RunInBackground;
}

export function createSignInService(dependencies: Dependencies): SignInService {
  const { auth, codes, entry, limiter, mailer, runInBackground } = dependencies;

  return {
    async withPassword({ email, password }, { ip, deviceLabel }) {
      await limiter.take(limits.signInPerIp, ip);
      await limiter.take(limits.signInPerEmail, email);

      const login = await auth.checkPassword(email, password);
      if (!login) throw new AppError("wrong_credentials", "The email or the password is wrong.");
      return entry.enter({ ...login, email }, { deviceLabel });
    },

    async sendCode({ email }, { ip }) {
      const { challengeId, code } = await codes.create("sign-in", { email }, ip);
      runInBackground("send a sign-in code", async () => {
        const login = await auth.findLogin(email);
        if (login?.isConfirmed) await mailer.send(email, emails.signIn(code));
      });
      return { challengeId };
    },

    async withCode(answer, { ip, deviceLabel }) {
      const { email } = await codes.check("sign-in", answer, ip);
      const login = await auth.findLogin(email);
      if (!login?.isConfirmed) throw wrongCode();

      await codes.use(answer.challengeId);
      return entry.enter({ subject: login.subject, email }, { deviceLabel });
    },
  };
}
