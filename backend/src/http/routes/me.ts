import { meSchema, type Me } from "@compilex/shared";
import { isDemoUser } from "../../policies/permissions.ts";
import { route, type Caller } from "../route.ts";

export const meRoutes = () => [
  route({
    method: "get",
    path: "/me",
    about: "Who is signed in, or nobody",
    answer: meSchema,
    allow: "account.look",
    handle: ({ caller }) => Promise.resolve(describeCaller(caller)),
  }),
  route({
    method: "post",
    path: "/auth/sign-out",
    about: "Ends this session",
    allow: "account.sign_out",
    handle: ({ endSession }) => endSession(),
  }),
];

function describeCaller({ kind, current }: Caller): Me {
  if (!current) return { state: "signed_out", user: null };
  if (kind === "half_signed_in") return { state: "second_step", user: null };

  const { user, hasTwoStep } = current;
  const isDemo = isDemoUser(user);
  return {
    state: "signed_in",
    user: {
      email: user.email,
      role: user.role,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      links: user.links,
      isPublic: user.isPublic,
      createdAt: user.createdAt.toISOString(),
      needsWelcome: user.welcomedAt === null,
      hasTwoStep,
      needsTwoStep: user.role === "admin" && !isDemo && !hasTwoStep,
      isDemo,
    },
  };
}
