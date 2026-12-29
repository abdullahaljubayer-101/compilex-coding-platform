import {
  codeSentSchema,
  confirmCodeSchema,
  confirmSignUpSchema,
  passwordSignInSchema,
  requestCodeSchema,
  resetPasswordSchema,
  signInResultSchema,
  signUpSchema,
  type SignInResult,
} from "@compilex/shared";
import type { Entry } from "../../services/account/entry.ts";
import type { Services } from "../../services/index.ts";
import type { OpenSession } from "../../services/sessions.ts";
import { route } from "../route.ts";

export const signInRoutes = ({ signIn, signUp, reset }: Pick<Services, "signIn" | "signUp" | "reset">) => [
  route({
    method: "post",
    path: "/auth/sign-up",
    about: "Sends a code to a new email address. The answer is the same for a known one",
    answer: codeSentSchema,
    allow: "account.sign_in",
    body: signUpSchema,
    handle: ({ body, caller }) => signUp.start(body, caller),
  }),
  route({
    method: "post",
    path: "/auth/sign-up/confirm",
    about: "Checks the code, and creates the account with a password",
    answer: signInResultSchema,
    allow: "account.sign_in",
    body: confirmSignUpSchema,
    async handle({ body, caller, startSession }): Promise<SignInResult> {
      const entry = await signUp.confirm(body, caller);
      return entry === "choose_password" ? { next: entry } : openDoor(entry, startSession);
    },
  }),
  route({
    method: "post",
    path: "/auth/sign-in",
    about: "Signs in with an email address and a password",
    answer: signInResultSchema,
    allow: "account.sign_in",
    body: passwordSignInSchema,
    handle: async ({ body, caller, startSession }) => openDoor(await signIn.withPassword(body, caller), startSession),
  }),
  route({
    method: "post",
    path: "/auth/code",
    about: "Sends a code for signing in without a password",
    answer: codeSentSchema,
    allow: "account.sign_in",
    body: requestCodeSchema,
    handle: ({ body, caller }) => signIn.sendCode(body, caller),
  }),
  route({
    method: "post",
    path: "/auth/code/confirm",
    about: "Signs in with the code from the email",
    answer: signInResultSchema,
    allow: "account.sign_in",
    body: confirmCodeSchema,
    handle: async ({ body, caller, startSession }) => openDoor(await signIn.withCode(body, caller), startSession),
  }),
  route({
    method: "post",
    path: "/auth/forgot",
    about: "Sends a code for a new password",
    answer: codeSentSchema,
    allow: "account.sign_in",
    body: requestCodeSchema,
    handle: ({ body, caller }) => reset.sendCode(body, caller),
  }),
  route({
    method: "post",
    path: "/auth/reset",
    about: "Saves a new password with the code from the email",
    answer: signInResultSchema,
    allow: "account.sign_in",
    body: resetPasswordSchema,
    handle: async ({ body, caller, startSession }) => openDoor(await reset.confirm(body, caller), startSession),
  }),
];

async function openDoor(
  { session, result }: Entry,
  startSession: (session: OpenSession) => Promise<void>,
): Promise<SignInResult> {
  await startSession(session);
  return result;
}
