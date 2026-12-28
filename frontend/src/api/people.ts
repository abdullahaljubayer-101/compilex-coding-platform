import { publicProfileSchema } from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

const pathOf = (username: string) => `/people/${encodeURIComponent(username)}`;

export const usePerson = (username: string) =>
  useQuery({ queryKey: ["person", username], queryFn: () => api.get(pathOf(username), publicProfileSchema) });

/** Follows a person, or stops it. Afterwards everything that shows people is read again. */
export function useFollow(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (follows: boolean) => api.send(follows ? "PUT" : "DELETE", `${pathOf(username)}/follow`),
    onSettled: () => queryClient.invalidateQueries({ predicate: ({ queryKey }) => ["person", "leaderboard"].includes(String(queryKey[0])) }),
  });
}
