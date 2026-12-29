import {
  contentItemSchema,
  contentListSchema,
  type ContentItem,
  type ContentReset,
  type ContentTexts,
  type ContentVisibility,
} from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

const key = "content";
const pathOf = (type: string, slug: string) => `/admin/content/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`;

export const useContentList = () => useQuery({ queryKey: [key], queryFn: () => api.get("/admin/content", contentListSchema) });

/** Read once for each visit of the page. While somebody writes, no newer version slips in between. */
export const useContentItem = (type: string, slug: string) =>
  useQuery({
    queryKey: [key, type, slug],
    queryFn: () => api.get(pathOf(type, slug), contentItemSchema),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });

/** The texts are on many pages, so all of them are read again. */
function useContentChange<Input extends object>({ type, slug }: ContentItem, method: "PUT" | "POST", step: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => api[method === "PUT" ? "put" : "post"](`${pathOf(type, slug)}${step}`, input, contentItemSchema),
    onSuccess: () => queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== key || queryKey.length === 1 }),
  });
}

export const useSaveTexts = (item: ContentItem) => useContentChange<ContentTexts>(item, "PUT", "");
export const useSetHidden = (item: ContentItem) => useContentChange<ContentVisibility>(item, "POST", "/visibility");
export const useResetContent = (item: ContentItem) => useContentChange<ContentReset>(item, "POST", "/reset");
