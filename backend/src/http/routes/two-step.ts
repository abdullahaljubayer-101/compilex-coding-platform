import {
  confirmTwoStepSchema,
  recoveryCodesSchema,
  requestTwoStepSchema,
  secondStepSchema,
  signInResultSchema,
  startTwoStepSchema,
  stopTwoStepSchema,
  twoStepStatusSchema,
  type SignInResult,
} from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const twoStepRoutes = ({ twoStep }: Pick<Services, "twoStep">) => [
  route({
    method: "post",
    path: "/auth/second-step",
    about: "The code of the authenticator app, or a recovery code",
    answer: signInResultSchema,
    allow: "account.second_step",
    body: secondStepSchema,
    async handle({ body, caller, startSession }): Promise<SignInResult> {
      await startSession(await twoStep.finishSignIn(sessionOf(caller), body.code, caller.deviceLabel));
      return { next: "done" };
    },
  }),
  route({
    method: "get",
    path: "/me/two-factor",
    about: "Whether two-step sign-in is on, and how many recovery codes are left",
    answer: twoStepStatusSchema,
    allow: "account.secure",
    handle: ({ caller }) => twoStep.status(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/me/two-factor/start",
    about: "Makes a new secret for the authenticator app",
    answer: startTwoStepSchema,
    allow: "account.secure",
    body: requestTwoStepSchema,
    handle: ({ body, caller }) => twoStep.start(sessionOf(caller).user, body),
  }),
  route({
    method: "post",
    path: "/me/two-factor/confirm",
    about: "Turns two-step sign-in on, and gives the recovery codes once",
    answer: recoveryCodesSchema,
    allow: "account.secure",
    body: confirmTwoStepSchema,
    handle: ({ body, caller }) => twoStep.confirm(sessionOf(caller), body.code),
  }),
  route({
    method: "post",
    path: "/me/two-factor/disable",
    about: "Turns two-step sign-in off",
    allow: "account.secure",
    body: stopTwoStepSchema,
    handle: ({ body, caller }) => twoStep.stop(sessionOf(caller).user, body),
  }),
];
