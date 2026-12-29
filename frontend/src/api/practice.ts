import {
  draftListSchema,
  problemListSchema,
  problemSchema,
  submissionListSchema,
  submissionSchema,
  type ProblemSummary,
} from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import type { CodeLanguage } from "@/features/code/CodeEditor";
import { api } from "./client";

const pathOf = (slug: string) => `/problems/${encodeURIComponent(slug)}`;

/** Everything here depends on who is signed in. `useIdentityChange` throws it away when that changes. */
const keys = {
  all: ["practice"],
  list: ["practice", "list"],
  problem: (slug: string) => ["practice", "problem", slug],
  submissions: (slug: string) => ["practice", "submissions", slug],
  submission: (id: string) => ["practice", "submission", id],
  drafts: (slug: string) => ["practice-drafts", slug],
};

export const useProblems = () => useQuery({ queryKey: keys.list, queryFn: () => api.get("/problems", problemListSchema) });

export const useProblem = (slug: string) =>
  useQuery({ queryKey: keys.problem(slug), queryFn: () => api.get(pathOf(slug), problemSchema) });

export const useSubmissions = (slug: string) =>
  useQuery({
    queryKey: keys.submissions(slug),
    queryFn: () => api.get(`${pathOf(slug)}/submissions`, submissionListSchema),
  });

export const useSubmission = (id: string) =>
  useQuery({
    queryKey: keys.submission(id),
    queryFn: () => api.get(`/submissions/${id}`, submissionSchema),
  });

/** Call it after handing in an answer: marks, points and lists may be different now. */
export function useRefreshPractice() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: keys.all });
}

export function useBookmark({ slug }: Pick<ProblemSummary, "slug">) {
  const refresh = useRefreshPractice();
  return useMutation({
    mutationFn: (isMarked: boolean) => api.send(isMarked ? "PUT" : "DELETE", `/bookmarks/problem/${encodeURIComponent(slug)}`),
    onSettled: refresh,
  });
}

/** Read once when the editor opens. Afterwards the editor knows best what is in it. */
export const useServerDrafts = (slug: string, isSignedIn: boolean) =>
  useQuery({
    queryKey: keys.drafts(slug),
    queryFn: () => api.get(`${pathOf(slug)}/drafts`, draftListSchema),
    enabled: isSignedIn,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });

/** Saves a draft, or removes it when `code` is null. Afterwards `useServerDrafts` knows it too. */
export function useSaveServerDraft(slug: string) {
  const queryClient = useQueryClient();
  return async (language: CodeLanguage, code: string | null): Promise<void> => {
    const path = `${pathOf(slug)}/drafts/${language}`;
    await (code === null ? api.sendAndLeave("DELETE", path) : api.sendAndLeave("PUT", path, { code }));
    queryClient.setQueryData<z.infer<typeof draftListSchema>>(keys.drafts(slug), (before) => {
      if (!before) return before;
      const others = before.drafts.filter((draft) => draft.language !== language);
      return { drafts: code === null ? others : [{ language, code, updatedAt: new Date().toISOString() }, ...others] };
    });
  };
}
