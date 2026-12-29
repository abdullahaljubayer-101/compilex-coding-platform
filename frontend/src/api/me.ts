import { meSchema, type Me, type Role } from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { clearDrafts } from "@/lib/drafts";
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

/** After a change of the own profile or its safety settings. */
export function useRefreshMe() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: key });
}

/** Signs out and opens the given page. It leaves the old page first, because that one may need a signed-in person. */
export function useSignOut() {
  const { user } = useMe();
  const refresh = useIdentityChange();
  const navigate = useNavigate();
  return useMutation<void, Error, string | undefined>({
    mutationFn: () => api.send("POST", "/auth/sign-out"),
    onSettled: async (_data, error, goTo) => {
      // The next person at this computer should not find the code. After the demo, the same person often goes on.
      if (!error && !user?.isDemo) clearDrafts();
      if (goTo && !error) await navigate(goTo);
      await refresh();
    },
  });
}

export function useEnterDemo() {
  const refresh = useIdentityChange();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: ({ role }: { role: Role; goTo: string }) => api.send("POST", "/demo/enter", { role }),
    onSuccess: async (_data, { goTo }) => {
      await refresh();
      await navigate(goTo);
    },
  });
}

/** Goes on in another role of the same demo visit, on this page or on another one. */
export function useSwitchRole() {
  const refresh = useIdentityChange();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: ({ role }: { role: Role; goTo?: string }) => api.send("POST", "/demo/switch", { role }),
    onSettled: async (_data, error, { goTo }) => {
      await refresh();
      if (goTo && !error) await navigate(goTo);
    },
  });
}
