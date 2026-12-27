import {
  confirmTwoStepSchema,
  requestTwoStepSchema,
  secondStepSchema,
  stopTwoStepSchema,
  type SignInResult,
} from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const twoStepRoutes = ({ twoStep }: Pick<Services, "twoStep">) => [
  route({
    method: "post",
    path: "/auth/second-step",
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
    allow: "account.secure",
    handle: ({ caller }) => twoStep.status(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/me/two-factor/start",
    allow: "account.secure",
    body: requestTwoStepSchema,
    handle: ({ body, caller }) => twoStep.start(sessionOf(caller).user, body),
  }),
  route({
    method: "post",
    path: "/me/two-factor/confirm",
    allow: "account.secure",
    body: confirmTwoStepSchema,
    handle: ({ body, caller }) => twoStep.confirm(sessionOf(caller), body.code),
  }),
  route({
    method: "post",
    path: "/me/two-factor/disable",
    allow: "account.secure",
    body: stopTwoStepSchema,
    handle: ({ body, caller }) => twoStep.stop(sessionOf(caller).user, body),
  }),
];
