import { boardSchema, type BoardName } from "@compilex/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "./client";

const pathOf = (board: BoardName, page: number) =>
  board === "friends" ? `/leaderboard/friends?page=${page}` : `/leaderboard?board=${board}&page=${page}`;

export const useBoard = (board: BoardName, page: number, isAllowed: boolean) =>
  useQuery({
    queryKey: ["leaderboard", board, page],
    queryFn: () => api.get(pathOf(board, page), boardSchema),
    enabled: isAllowed,
    // The next page of the same board appears without an empty moment. Another board starts new.
    placeholderData: (before, query) => (query?.queryKey[1] === board ? keepPreviousData(before) : undefined),
  });
