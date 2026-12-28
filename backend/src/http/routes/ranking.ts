import { boardPageSchema, boardQuerySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { readerOf, route } from "../route.ts";

export const rankingRoutes = ({ ranking }: Pick<Services, "ranking">) => [
  route({
    method: "get",
    path: "/leaderboard",
    allow: "ranking.read",
    query: boardQuerySchema,
    handle: ({ query, caller }) => ranking.board(caller.scope, readerOf(caller), query.board, query.page),
  }),
  route({
    method: "get",
    path: "/leaderboard/friends",
    allow: "people.follow",
    query: boardPageSchema,
    handle: ({ query, caller }) => ranking.board(caller.scope, readerOf(caller), "friends", query.page),
  }),
];
