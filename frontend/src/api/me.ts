import { meSchema, type Me, type Role } from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

const key = ["me"];

/** Who is signed in. While it loads, `me` is undefined. */
export function useMe() {
  const { data, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => api.get("/me", meSchema),
    staleTime: 60_000,
  });
  return { me: data, user: data?.user ?? null, error, retry: refetch };
}

/** Call it after everything that signs a person in or out. Nothing of the person before may stay on the screen. */
export function useIdentityChange() {
  const queryClient = useQueryClient();
  return async (): Promise<Me> => {
    const me = await queryClient.fetchQuery({ queryKey: key, queryFn: () => api.get("/me", meSchema), staleTime: 0 });
    queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== key[0] });
    return me;
  };
}

export function useSignOut() {
  const refresh = useIdentityChange();
  return useMutation({ mutationFn: () => api.send("POST", "/auth/sign-out"), onSettled: refresh });
}

export function useEnterDemo() {
  const refresh = useIdentityChange();
  return useMutation({
    mutationFn: (role: Role) => api.send("POST", "/demo/enter", { role }),
    onSuccess: refresh,
  });
}
