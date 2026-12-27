import { demoRoleSchema, type EmailPreviews } from "@compilex/shared";
import { emails } from "../../services/emails/contents.ts";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

/** Not a real code. It opens nothing. */
const exampleCode = "123456";

export const demoRoutes = ({ demo }: Pick<Services, "demo">) => [
  route({
    method: "post",
    path: "/demo/enter",
    allow: "demo.enter",
    body: demoRoleSchema,
    async handle({ body, caller, visitCookie, startSession }) {
      const { ip, deviceLabel } = caller;
      const { session, visit } = await demo.enter(body.role, { visitToken: visitCookie.read(), ip, deviceLabel });
      visitCookie.set(visit);
      await startSession(session);
    },
  }),
  route({
    method: "post",
    path: "/demo/switch",
    allow: "demo.use",
    body: demoRoleSchema,
    async handle({ body, caller, startSession }) {
      await startSession(await demo.switchRole(sessionOf(caller).user, body.role, caller.deviceLabel));
    },
  }),
  route({
    method: "post",
    path: "/demo/leave",
    allow: "demo.use",
    handle: ({ endSession }) => endSession(),
  }),
  route({
    method: "get",
    path: "/demo/emails",
    allow: "demo.use",
    handle: ({ caller }): Promise<EmailPreviews> =>
      Promise.resolve({
        signUp: emails.signUp(sessionOf(caller).user.displayName, exampleCode),
        signIn: emails.signIn(exampleCode),
        reset: emails.reset(exampleCode),
      }),
  }),
];
