import type { CodeSent } from "@compilex/shared";
import type { AuthProvider } from "../../ports/auth-provider.ts";
import type { RunInBackground } from "../../ports/background.ts";
import type { Repositories } from "../../ports/database.ts";
import { emails } from "../emails/contents.ts";
import type { Mailer } from "../mailer.ts";
import { wrongCode, type CodeService } from "./codes.ts";
import type { Entry, EntryService } from "./entry.ts";
import { refusePassword } from "./refused-password.ts";
import type { Visitor } from "./sign-in.ts";

export interface ResetService {
  sendCode(input: { email: string }, visitor: Visitor): Promise<CodeSent>;
  /** Sets the new password, ends all sessions and signs the person in. Two-step sign-in is still asked for. */
  confirm(input: { challengeId: string; code: string; password: string }, visitor: Visitor): Promise<Entry>;
}

interface Dependencies {
  auth: AuthProvider;
  codes: CodeService;
  entry: EntryService;
  mailer: Mailer;
  repositories: Repositories;
  runInBackground: RunInBackground;
}

export function createResetService(dependencies: Dependencies): ResetService {
  const { auth, codes, entry, mailer, runInBackground } = dependencies;
  const { users, sessions } = dependencies.repositories;

  return {
    async sendCode({ email }, { ip }) {
      const { challengeId, code } = await codes.create("reset", { email }, ip);
      runInBackground("send a reset code", async () => {
        const login = await auth.findLogin(email);
        if (login?.isConfirmed) await mailer.send(email, emails.reset(code));
      });
      return { challengeId };
    },

    async confirm({ challengeId, code, password }, { ip, deviceLabel }) {
      const { email } = await codes.check("reset", { challengeId, code }, ip);
      const login = await auth.findLogin(email);
      if (!login?.isConfirmed) throw wrongCode();

      await codes.use(challengeId);
      await auth.setPassword(login.subject, password).catch((error: unknown) => refusePassword(error));
      const user = await users.findBySubject(login.subject);
      if (user) await sessions.removeOthers(user.id, null);
      runInBackground("tell about a new password", () => mailer.send(email, emails.passwordChanged()));
      return entry.enter({ subject: login.subject, email }, { deviceLabel });
    },
  };
}
