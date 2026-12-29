import { changePasswordSchema, deleteAccountSchema, devicesSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const accountRoutes = ({ account }: Pick<Services, "account">) => [
  route({
    method: "get",
    path: "/me/sessions",
    about: "The devices that are signed in",
    answer: devicesSchema,
    allow: "account.devices",
    handle: ({ caller }) => account.listDevices(sessionOf(caller)),
  }),
  route({
    method: "post",
    path: "/auth/sign-out-others",
    about: "Ends all other sessions of this person",
    allow: "account.devices",
    handle: ({ caller }) => account.signOutOthers(sessionOf(caller)),
  }),
  route({
    method: "post",
    path: "/me/password",
    about: "Changes the password",
    allow: "account.secure",
    body: changePasswordSchema,
    handle: ({ body, caller }) => account.changePassword(sessionOf(caller), body),
  }),
  route({
    // Not DELETE, because some servers on the way drop the body of a DELETE, and the password is in it.
    method: "post",
    path: "/me/delete",
    about: "Deletes the account with everything in it. The login stays, because other apps use it",
    allow: "account.secure",
    body: deleteAccountSchema,
    async handle({ body, caller, endSession }) {
      await account.remove(sessionOf(caller), body);
      await endSession();
    },
  }),
];
