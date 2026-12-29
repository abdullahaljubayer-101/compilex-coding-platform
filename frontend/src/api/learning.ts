import { courseSchema, learningSchema, lessonSchema, quizResultSchema, tutorialSchema, type QuizInput } from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

const coursePath = (slug: string) => `/courses/${encodeURIComponent(slug)}`;
const lessonPath = (course: string, lesson: string) => `${coursePath(course)}/lessons/${encodeURIComponent(lesson)}`;

/** Everything here depends on who is signed in. `useIdentityChange` throws it away when that changes. */
export const useLearning = () => useQuery({ queryKey: ["learning"], queryFn: () => api.get("/learning", learningSchema) });

export const useCourse = (slug: string) =>
  useQuery({ queryKey: ["learning", "course", slug], queryFn: () => api.get(coursePath(slug), courseSchema) });

export const useLesson = (course: string, lesson: string) =>
  useQuery({
    queryKey: ["learning", "lesson", course, lesson],
    queryFn: () => api.get(lessonPath(course, lesson), lessonSchema),
  });

export const useTutorial = (slug: string) =>
  useQuery({
    queryKey: ["learning", "tutorial", slug],
    queryFn: () => api.get(`/tutorials/${encodeURIComponent(slug)}`, tutorialSchema),
  });

/** Starts or leaves a course or a path. */
export function useEnroll(type: "course" | "path", slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (starts: boolean) => api.send(starts ? "PUT" : "DELETE", `/enrollments/${type}/${encodeURIComponent(slug)}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["learning"] }),
  });
}

export function useSave(type: "course" | "tutorial", slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isSaved: boolean) => api.send(isSaved ? "PUT" : "DELETE", `/bookmarks/${type}/${encodeURIComponent(slug)}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["learning"] }),
  });
}

/** Checks the answers. A passed quiz can change points, badges and places, so the pages that show them are read again. */
export function useQuiz(course: string, lesson: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: QuizInput) => api.post(`${lessonPath(course, lesson)}/quiz`, input, quizResultSchema),
    onSuccess: ({ isPassed }) =>
      isPassed &&
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) => ["learning", "practice", "person", "leaderboard"].includes(String(queryKey[0])),
      }),
  });
}
