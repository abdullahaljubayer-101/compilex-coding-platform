import type { CodeSent, SignUpRole } from "@compilex/shared";
import type { AuthProvider } from "../../ports/auth-provider.ts";
import type { RunInBackground } from "../../ports/background.ts";
import { emails } from "../emails/contents.ts";
import type { Mailer } from "../mailer.ts";
import { wrongCode, type CodeService } from "./codes.ts";
import type { Entry, EntryService } from "./entry.ts";
import { refusePassword } from "./refused-password.ts";
import type { Visitor } from "./sign-in.ts";

export interface SignUpService {
  /** Answers the same for every address. Nothing is created yet. */
  start(input: { email: string; displayName: string; role: SignUpRole }, visitor: Visitor): Promise<CodeSent>;

  /**
   * Without a password, a new address gets "choose_password" and sends the same code again with one.
   * A known address is signed in, and its password stays as it is.
   */
  confirm(
    input: { challengeId: string; code: string; password?: string | undefined },
    visitor: Visitor,
  ): Promise<Entry | "choose_password">;
}

interface Dependencies {
  auth: AuthProvider;
  codes: CodeService;
  entry: EntryService;
  mailer: Mailer;
  runInBackground: RunInBackground;
}

export function createSignUpService({ auth, codes, entry, mailer, runInBackground }: Dependencies): SignUpService {
  return {
    async start({ email, displayName, role }, { ip }) {
      const { challengeId, code } = await codes.create("sign-up", { email, displayName, role }, ip);
      runInBackground("send a sign-up code", async () => {
        const login = await auth.findLogin(email);
        const content = login?.isConfirmed ? emails.signUpWithKnownEmail(code) : emails.signUp(displayName, code);
        await mailer.send(email, content);
      });
      return { challengeId };
    },

    async confirm({ challengeId, code, password }, { ip, deviceLabel }) {
      const { email, displayName = "New member", role = "learner" } = await codes.check(
        "sign-up",
        { challengeId, code },
        ip,
      );
      const options = { deviceLabel, profile: { displayName, role } };

      const known = await auth.findLogin(email);
      if (known?.isConfirmed) {
        await codes.use(challengeId);
        return entry.enter({ subject: known.subject, email }, options);
      }
      if (password === undefined) {
        await codes.allowMoreTime(challengeId);
        return "choose_password";
      }

      await codes.use(challengeId);
      const created = await auth.createLogin(email, password).catch((error: unknown) => refusePassword(error));
      // Null when the same person confirmed this address somewhere else in the last moment.
      if (!created) throw wrongCode();
      return entry.enter({ ...created, email }, options);
    },
  };
}
