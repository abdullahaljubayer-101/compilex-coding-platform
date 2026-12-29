import {
  answeredSchema,
  assistantStatusSchema,
  chatDetailsSchema,
  chatListSchema,
  noticeVersion,
  type ChatDetails,
  type Question,
} from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

/** Everything here depends on who is signed in. `useIdentityChange` throws it away when that changes. */
const keys = {
  status: ["assistant", "status"],
  chats: ["assistant", "chats"],
  chat: (id: string) => ["assistant", "chat", id],
};

export const useAssistantStatus = (isSignedIn = true) =>
  useQuery({
    queryKey: keys.status,
    queryFn: () => api.get("/assistant/status", assistantStatusSchema),
    enabled: isSignedIn,
    // So the page notices by itself when the assistant works again.
    refetchInterval: ({ state }) => (state.data?.state === "waiting" ? 60_000 : false),
  });

export const useChats = () => useQuery({ queryKey: keys.chats, queryFn: () => api.get("/assistant/chats", chatListSchema) });

export const useChat = (id: string | null) =>
  useQuery({
    queryKey: keys.chat(id ?? ""),
    queryFn: () => api.get(`/assistant/chats/${encodeURIComponent(id!)}`, chatDetailsSchema),
    enabled: id !== null,
  });

export function useAgree() {
  const queryClient = useQueryClient();
  return () =>
    api
      .send("POST", "/assistant/consent", { version: noticeVersion, isAdult: true })
      .then(() => queryClient.invalidateQueries({ queryKey: keys.status }));
}

export function useAsk() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (question: Question) => api.post("/assistant/messages", question, answeredSchema),
    onSuccess: ({ chat, messages }) => {
      queryClient.setQueryData<ChatDetails>(keys.chat(chat.id), (before) => ({ ...chat, messages: [...(before?.messages ?? []), ...messages] }));
      void queryClient.invalidateQueries({ queryKey: keys.chats });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.status }),
  });
}

export function useDeleteChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.send("DELETE", `/assistant/chats/${encodeURIComponent(id)}`),
    onSuccess: (_data, id) => queryClient.removeQueries({ queryKey: keys.chat(id) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.chats }),
  });
}
